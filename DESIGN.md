# Design Document — ne365 Multi-Service Platform

> Deep architectural dive into the ne365 microservice platform: service boundaries, communication patterns, data ownership, concurrency strategies, and the Hexagonal architecture that keeps domain logic pure.

---

## 📑 Table of Contents

- [1. System Context](#1-system-context)
- [2. Service Boundaries](#2-service-boundaries)
- [3. Communication Patterns](#3-communication-patterns)
- [4. Data Ownership](#4-data-ownership)
- [5. Hexagonal Architecture](#5-hexagonal-architecture)
- [6. Concurrency & Race Safety](#6-concurrency--race-safety)
- [7. Real-Time Driver Push](#7-real-time-driver-push)
- [8. Payment Gateway Integration](#8-payment-gateway-integration)
- [9. Sequence Diagrams](#9-sequence-diagrams)
- [10. Failure Modes & Resilience](#10-failure-modes--resilience)
- [11. Scaling Considerations](#11-scaling-considerations)

---

## 1. System Context

ne365 is a super-app backend. Clients (mobile/web) talk to a single HTTP entry point — **api-gateway** — which validates JWTs, transforms requests, and fans out to five specialized microservices over NestJS TCP transport.

```
                            ┌────────────┐
                            │   Client   │
                            │ (Mobile/Web)│
                            └─────┬──────┘
                                  │
                    ┌─────────────▼──────────────┐
                    │      api-gateway :3000      │
                    │  ┌────────────────────────┐ │
                    │  │ JWT Auth (passport-jwt) │ │
                    │  │ ValidationPipe         │ │
                    │  │ RpcExceptionFilter     │ │
                    │  │ DriverGateway (Socket) │ │
                    │  └────────────────────────┘ │
                    └──┬───┬───┬───┬───┬───┬───────┘
                       │   │   │   │   │   │
            TCP 4000   │   │   │   │   │   │  4004
                  ┌────▼┐ ┌▼┐ ┌▼┐ ┌▼┐ ┌▼┐ ┌▼─────┐
                  │core│ │taxi│ │food│ │pay│ │inst│
                  └─┬──┘ └─┬─┘ └─┬─┘ └─┬─┘ └─┬───┘
                    │      │     │     │     │
                    ▼      ▼     ▼     ▼     ▼
                  PostgreSQL (5 databases) + Redis
```

---

## 2. Service Boundaries

Each service has **single responsibility** and **owns its data**. No service reads another's database directly — all cross-service data access is via TCP message patterns.

| Service | Owns | Database | Tables |
|---|---|---|---|
| **core-services** | Identity, money storage, communication | `core_service` | `users`, `wallets`, `transactions`, `refresh_tokens` |
| **taxi-services** | Ride lifecycle, driver profile, fare logic, driver allocation | `taxi_service` | `rides`, `drivers` |
| **food-services** | Restaurant catalog, order management | `food_service` | `restaurants`, `menu_items`, `food_orders` |
| **payment-services** | Payment gateway orchestration | `payment_service` | `payments` |
| **installment-services** | BNPL plan lifecycle | `installment_service` | `installment_plans`, `installment_payments` |
| **api-gateway** | HTTP routing, auth, validation, WebSocket | (none) | (stateless) |

**Why this split?** Ride-hailing, food, payments, and installments have different scaling profiles, regulatory constraints, and release cadences. Splitting them lets us scale taxi-services (high write volume during peak hours) independently from installment-services (low volume, high compliance).

---

## 3. Communication Patterns

### 3.1 Synchronous Request/Response (TCP)

All inter-service communication uses NestJS TCP transport with `ClientProxy.send(pattern, data)` → `firstValueFrom(observable)`. Patterns are either:

- **String patterns** (most services): `'ride_create'`, `'users_find_by_id'`, `'payment_create'`, etc.
- **Object patterns** (food + installment): `{ cmd: 'food_create_order' }`, `{ cmd: 'installment_create_request' }`.

The mix is historical (food/installment were added later). Both work because NestJS JSON-serializes the pattern and matches on deep equality.

### 3.2 Asynchronous Pub/Sub (Redis)

Driver notifications use Redis Pub/Sub:

```
taxi-services                     api-gateway                     Driver app
     │                                 │                              │
     │ PUBLISH driver:offer:5 {...}    │                              │
     ├────────────────────────────────►│                              │
     │                                 │ socket.to('driver:5')        │
     │                                 │   .emit('ride_offer', ...)   │
     │                                 ├─────────────────────────────►│
     │                                 │                              │ modal shown
```

This decouples the publish (synchronous in taxi-service) from the WebSocket fan-out (handled by api-gateway's `DriverGateway`).

### 3.3 WebSocket (Client-Facing)

Drivers connect to `ws://gateway:3000/driver?driverId=5`. The gateway:

1. On connect, joins socket to room `driver:5`.
2. Subscribes to Redis channels `driver:offer:*` and `driver:offer_closed:*` via `psubscribe`.
3. On Redis message, parses JSON, extracts `driverId` from channel name, emits to socket room.

**Why not direct WebSocket from taxi-service?** Because the api-gateway already handles JWT auth and is the only service exposed to the internet. Taxi-service is internal-only.

---

## 4. Data Ownership

### 4.1 User Identity

`users` table lives in `core-services`. Other services reference users by `userId: number` (the core-services `users.id`). Cross-service user lookups happen via `users_find_by_id` TCP pattern.

**Why not duplicate user data?** Single source of truth prevents inconsistency. The cost is a TCP round-trip per user lookup — acceptable given the low frequency.

### 4.2 Driver Profile

`drivers` table lives in `taxi-services` (despite Drivers being Users). This is intentional:

- Driver-specific fields (vehicle info, license, rating, total rides) are only relevant to taxi-services.
- The `userId` foreign key references core-services' `users.id`, but there's no DB-level FK (cross-database).
- Driver registration requires the user to exist in core-services first; taxi-services validates via `users_find_by_id`.

### 4.3 Wallet vs. Payment

Wallet (`core-services`) and Payment (`payment-services`) are separate:

- **Wallet** is the user's prepaid balance (stored value).
- **Payment** is a transaction with an external gateway (Zibal/Mellat).
- Wallet charging flow: `wallet_charge` → `payment_create` → user pays at gateway → `payment_verify` → `wallet_charge_confirm` (idempotent credit).

This separation lets us swap payment providers without touching wallet logic.

---

## 5. Hexagonal Architecture

Newer modules (Estimation, Driver, Allocation in taxi-services) follow Hexagonal (Ports & Adapters), inspired by the [routex](https://github.com/manishek14/routex) project:

```
src/modules/estimation/
├── domain/                          # Pure, no Nest/DB/HTTP deps
│   ├── fare-calculator.algorithm.ts # Pure functions
│   └── ports/
│       ├── routing.port.ts          # Interface: getRoute()
│       └── demand.port.ts           # Interface: getDemand()
├── application/
│   └── estimate-fare.usecase.ts     # Orchestrates domain + ports
├── infrastructure/
│   ├── neshan-routing.adapter.ts    # Implements RoutingPort with Neshan API
│   └── redis-demand.adapter.ts      # Implements DemandPort with Redis
├── dto/
│   └── estimate-fare.dto.ts         # class-validator
├── estimation.controller.ts         # @MessagePattern handler
└── estimation.module.ts             # DI wiring
```

### Why Hexagonal?

1. **Testability** — Domain algorithms (`calculateFare`, `computeSurgeMultiplier`, `decideWinner`) are pure functions. No mocks needed; test hundreds of cases in milliseconds.
2. **Swappability** — Replace Neshan with Google Maps by writing a new `RoutingPort` adapter. No changes to use case or domain.
3. **Clarity** — Each layer has one job. New developers understand the module in minutes.

### Token-based DI

Ports are injected via symbols:

```typescript
{ provide: ROUTING_PORT, useClass: NeshanRoutingAdapter }
```

This allows tests to swap the adapter:

```typescript
{ provide: ROUTING_PORT, useValue: mockRoutingPort }
```

---

## 6. Concurrency & Race Safety

### 6.1 Wallet Transactions (Pessimistic Locking)

`WalletService.transaction()` uses `setLock('pessimistic_write')`:

```typescript
const wallet = await walletRepo
  .createQueryBuilder('wallet')
  .setLock('pessimistic_write')
  .where('wallet.userId = :userId', { userId })
  .getOne();
```

This issues `SELECT ... FOR UPDATE`, preventing concurrent transactions from reading the same balance. Two concurrent withdrawals can't both succeed if the combined amount exceeds the balance.

### 6.2 Ride Allocation (Atomic Acquire)

`AcceptRideUseCase` uses Redis `SET NX EX`:

```typescript
const result = await client.set(
  `ride:allocation:${rideId}`,
  driverId,
  'EX', 86400,
  'NX',  // Only set if not exists
);
```

- `NX` ensures only the first driver's write succeeds.
- `EX 86400` ensures the lock auto-expires (24h) even if the service crashes.
- Subsequent drivers get `null` → return `ALREADY_ALLOCATED`.

This is race-safe even with 100 concurrent accept attempts — Redis serializes the `SET NX` command.

### 6.3 Wallet Charge Confirmation (Idempotent)

`confirmChargeWallet` is idempotent:

```typescript
if (transaction.isCompleted) {
  return { success: true, message: 'این تراکنش قبلاً تایید شده است' };
}
```

Payment gateways may retry callbacks. Without idempotency, a retried callback would double-credit the wallet.

### 6.4 Installment Payment (State Guard)

`payInstallment` checks current status before marking PAID:

```typescript
if (payment.status === 'PAID') {
  throw new BadRequestException('This installment is already paid');
}
```

Combined with wallet's pessimistic lock on withdraw, this prevents double-payment.

---

## 7. Real-Time Driver Push

### 7.1 Connection Lifecycle

```
Driver app                         api-gateway                    Redis
   │                                    │                            │
   │ io('/driver?driverId=5')           │                            │
   ├───────────────────────────────────►│                            │
   │                                    │ socket.join('driver:5')    │
   │                                    │ psubscribe('driver:offer:*')│
   │                                    ├───────────────────────────►│
   │ connected                          │                            │
   │                                    │                            │
   │ (taxi-service publishes offer)     │                            │
   │                                    │ ◄─pmessage─────────────────│
   │                                    │ extract driverId from chan │
   │ ◄─ride_offer event─────────────────│                            │
   │                                    │                            │
```

### 7.2 Why Pub/Sub + WebSocket (not direct WebSocket)?

- **Decoupling**: taxi-service doesn't know about WebSocket connections. It just publishes to Redis.
- **Scalability**: If we scale api-gateway to multiple instances, each subscribes to Redis. Socket.IO's Redis adapter handles cross-instance broadcast.
- **Resilience**: If api-gateway restarts, taxi-service's publish isn't lost (Redis buffers Pub/Sub briefly; drivers reconnect).

### 7.3 Room-Based Routing

Each driver joins room `driver:<driverId>`. The gateway forwards Redis messages to the room:

```typescript
this.server.to(`driver:${driverId}`).emit('ride_offer', data);
```

This is O(1) lookup — Socket.IO maintains a socket-to-room map.

---

## 8. Payment Gateway Integration

### 8.1 Strategy Pattern

`PaymentService` dispatches to one of two adapters based on `provider`:

```typescript
switch (dto.provider) {
  case PaymentProvider.ZIBAL:
    result = await this.zibalAdapter.requestPayment({...});
    break;
  case PaymentProvider.MELLAT:
    result = await this.mellatAdapter.requestPayment({...});
    break;
  default:
    throw new BadRequestException(`درگاه ${dto.provider} پشتیبانی نمی‌شود`);
}
```

### 8.2 Adapter Differences

| Aspect | Zibal | Mellat |
|---|---|---|
| Protocol | REST (axios) | SOAP (soap npm package) |
| Test mode | Sandbox merchant code | `banktest.ir` URL swap via `MELLAT_TEST_MODE` |
| Verify flow | `trackId` → verify result | `saleOrderId` + `saleReferenceId` → verify |
| Refund | REST call with `trackId` + `amount` | SOAP call with order IDs |
| Error messages | English from API | Persian error code table (codes 0, 11, 12, ..., 39) |

### 8.3 Idempotent Verify

```typescript
if (payment.status === PaymentStatus.PAID) {
  return { success: true, message: 'پرداخت قبلاً تایید شده است', paymentId: payment.id };
}
```

Gateways retry callbacks on network failure. Without this check, a retried callback would re-call the gateway's verify endpoint and potentially cause double-credit in wallet.

### 8.4 Order ID Collision Handling

```typescript
let existing = await this.paymentRepo.findOne({ where: { orderId, provider } });
while (existing) {
  orderId = this.generateUniqueOrderId();
  existing = await this.paymentRepo.findOne({ where: { orderId, provider } });
}
```

Generates `orderId = <last5digitsOfTimestamp><random5digits>`. Loops until unique — handles the rare collision case.

---

## 9. Sequence Diagrams

### 9.1 Ride Creation + Allocation (Happy Path)

```
Rider   Gateway   taxi-svc   core-svc   Redis   payment-svc   Driver(s)
  │        │         │          │         │          │            │
  │ POST /rides     │         │          │         │            │
  ├───────►│        │         │          │         │            │
  │        │ ride_create      │          │         │            │
  │        ├────────►│        │          │         │            │
  │        │         │ users_find_by_id  │         │            │
  │        │         ├───────►│          │         │            │
  │        │         │ ◄──────┤ user     │         │            │
  │        │         │        │          │         │            │
  │        │         │ calculateFare()   │         │            │
  │        │         │ save ride (PG)    │         │            │
  │        │         │                  │         │            │
  │        │         │ payment_create (timeout 5s) │            │
  │        │         ├─────────────────────────────►│           │
  │        │         │ ◄────────────────────────────┤ payment   │
  │        │         │                  │         │            │
  │        │         │ (call allocation_broadcast internally)   │
  │        │         │ GEORADIUS drivers │         │            │
  │        │         ├────────────────────────────►│            │
  │        │         │ ◄───────────────────────────┤ drivers[]  │
  │        │         │                  │         │            │
  │        │         │ PUBLISH driver:offer:{id}   │            │
  │        │         ├────────────────────────────►│            │
  │        │         │                  │         │            │
  │        │ ◄pmessage│                  │         │            │
  │        │ forward to socket room     │         │            │
  │        ├───────────────────────────────────────────────────►│ ride_offer
  │        │                  │         │         │            │
  │        │         │                  │         │            │
  │ ◄──────┤ ride + payment  │         │         │            │
  │        │         │          │         │          │            │
```

### 9.2 First-Accept Race

```
Driver-A   Gateway   taxi-svc   Redis
   │          │         │         │
   │ PATCH /allocation/rides/{id}/accept (driverId=A)
   ├─────────►│        │         │
   │          │ allocation_accept (A)
   │          ├────────►│        │
   │          │         │ SET ride:alloc:{id} A NX EX 86400
   │          │         ├────────►│
   │          │         │ ◄───────┤ 'OK' (WINNER)
   │          │         │         │
   │          │         │ update ride status → ACCEPTED
   │          │         │ getOfferedDrivers()
   │          │         │ PUBLISH driver:offer_closed:{B,C,...}
   │          │         ├────────►│
   │          │ ◄───────┤ WINNER  │
   │ ◄────────┤ 200 WINNER       │
   │          │         │         │
   │          │         │         │
Driver-B     │         │         │
   │ PATCH /allocation/rides/{id}/accept (driverId=B)
   ├─────────►│        │         │
   │          │ allocation_accept (B)
   │          ├────────►│        │
   │          │         │ SET ride:alloc:{id} B NX EX 86400
   │          │         ├────────►│
   │          │         │ ◄───────┤ null (ALREADY_ALLOCATED)
   │          │         │ getWinnerDriverId()
   │          │         ├────────►│
   │          │         │ ◄───────┤ 'A'
   │          │ ◄───────┤ ALREADY_ALLOCATED (winner=A)
   │ ◄────────┤ 200 ALREADY_ALLOCATED
   │          │         │         │
```

---

## 10. Failure Modes & Resilience

### 10.1 Payment Service Unavailable

`TaxiService.createRide()` calls payment-service with a 5-second timeout and fallback to `null`:

```typescript
return await firstValueFrom(
  this.paymentClient.send(pattern, data).pipe(
    timeout(5000),
    catchError((err) => {
      this.logger.warn(`payment-service unavailable, continuing without payment`);
      return of(null);
    }),
  ),
);
```

**Trade-off**: Ride is created even if payment fails. This prioritizes user experience (ride confirmed) over payment integrity. The ride can be cancelled later if payment never succeeds.

### 10.2 Demand Service Unavailable

`EstimateFareUseCase` catches demand port failures and uses default values:

```typescript
try {
  demand = await this.demand.getDemand(...);
} catch (error) {
  console.warn('Demand service unavailable, using default values');
}
```

**Trade-off**: Estimation still works without Redis; surge defaults to max (2.0) since `onlineDrivers=0`.

### 10.3 Neshan API Unavailable

`NeshanRoutingAdapter` falls back to haversine distance + estimated time (30 km/h average):

```typescript
private haversineFallback(origin, destination): RouteInfo {
  const distanceInKm = haversineDistance(origin, destination);
  const durationInSeconds = Math.round(distanceInKm * 120); // 2 min/km
  return { distanceInKm, durationInSeconds };
}
```

**Trade-off**: Haversine underestimates real road distance (~20-30% shorter). The fallback is acceptable for estimation but not for final fare calculation.

### 10.4 Redis Connection Loss

- **Driver location**: Updates fail silently; driver appears offline to nearby queries.
- **Allocation**: `SET NX` fails → accept call throws → driver gets error. Ride allocation pauses until Redis recovers.
- **Pub/Sub**: Offer publish fails → broadcast returns 0 offered drivers. No ride offer reaches drivers.

**Mitigation**: Redis is a single point of failure. For production, use Redis Sentinel or Cluster.

### 10.5 Database Connection Loss

TypeORM throws on query → NestJS catches in `RpcExceptionFilter` (gateway) → HTTP 500 returned to client. No partial state — transactions roll back.

---

## 11. Scaling Considerations

### 11.1 Vertical vs. Horizontal

| Service | Scaling Profile | Strategy |
|---|---|---|
| api-gateway | CPU-bound (JWT validation, WebSocket) | Horizontal (stateless) |
| core-services | I/O-bound (DB + Redis) | Vertical first, then horizontal |
| taxi-services | CPU (fare calc) + I/O (Redis Geo) | Horizontal (stateless) |
| food-services | Low volume | Vertical |
| payment-services | Low volume, high compliance | Vertical (single instance) |
| installment-services | Very low volume | Vertical |

### 11.2 Database Scaling

- **Read replicas**: core-services (users, wallet) benefits most.
- **Sharding**: by `userId` (consistent hashing) — not yet implemented.
- **Connection pooling**: TypeORM's default pool (10 connections) is sufficient for current scale.

### 11.3 Redis Scaling

- **Geo Set**: Single key `drivers:online`. Scales to ~100k drivers before `GEORADIUS` slows.
- **Pub/Sub**: Channels are lightweight; scales to millions of messages/sec.
- **For >100k drivers**: Shard by region (e.g., `drivers:online:tehran`, `drivers:online:isfahan`).

### 11.4 WebSocket Scaling

- **Socket.IO Redis Adapter**: Required for multi-instance gateway. Already supported (ioredis in deps).
- **Sticky sessions**: Not needed since we use Redis adapter for cross-instance broadcast.

---

## 📐 Design Principles Summary

1. **Single Responsibility per service** — Each service owns one domain.
2. **Data ownership** — No shared databases; cross-service access via TCP.
3. **Hexagonal for complex domains** — Pure algorithms, swappable adapters.
4. **Race safety via atomic primitives** — Redis `SET NX`, PostgreSQL `FOR UPDATE`.
5. **Idempotency for callbacks** — Payment verify, wallet charge confirm.
6. **Graceful degradation** — Payment/demand/routing failures don't break core flow.
7. **Decoupled real-time** — Pub/Sub + WebSocket adapter, not direct coupling.

---

For implementation decisions and trade-offs, see [ENGINEERING_DECISIONS.md](./ENGINEERING_DECISIONS.md).
For test strategy, see [TESTING.md](./TESTING.md).
