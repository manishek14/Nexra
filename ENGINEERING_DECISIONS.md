# Engineering Decisions — ne365 Multi-Service Platform

> Architecture Decision Records (ADRs) for ne365. Each record captures a significant technical decision, the context that led to it, the alternatives considered, and the consequences.

---

## 📑 Table of Contents

- [ADR-001: Use NestJS TCP transport for inter-service communication](#adr-001-use-nestjs-tcp-transport-for-inter-service-communication)
- [ADR-002: Adopt Hexagonal architecture for new modules](#adr-002-adopt-hexagonal-architecture-for-new-modules)
- [ADR-003: Use Redis Geo Set for driver location tracking](#adr-003-use-redis-geo-set-for-driver-location-tracking)
- [ADR-004: Implement ride allocation as Broadcast + First-Accept](#adr-004-implement-ride-allocation-as-broadcast--first-accept)
- [ADR-005: Use Redis SET NX EX for atomic allocation acquire](#adr-005-use-redis-set-nx-ex-for-atomic-allocation-acquire)
- [ADR-006: Use Neshan API for routing instead of OSRM or Google Maps](#adr-006-use-neshan-api-for-routing-instead-of-osrm-or-google-maps)
- [ADR-007: Separate Wallet (core) from Payment (payment-service)](#adr-007-separate-wallet-core-from-payment-payment-service)
- [ADR-008: Use pessimistic locking for wallet transactions](#adr-008-use-pessimistic-locking-for-wallet-transactions)
- [ADR-009: Use Bull queue for SMS and payment lifecycle jobs](#adr-009-use-bull-queue-for-sms-and-payment-lifecycle-jobs)
- [ADR-010: Support both Zibal and Mellat payment gateways](#adr-010-support-both-zibal-and-mellat-payment-gateways)
- [ADR-011: Make ride creation resilient to payment-service failures](#adr-011-make-ride-creation-resilient-to-payment-service-failures)
- [ADR-012: Use object-cmd patterns for food and installment services](#adr-012-use-object-cmd-patterns-for-food-and-installment-services)
- [ADR-013: Last installment absorbs rounding residual](#adr-013-last-installment-absorbs-rounding-residual)
- [ADR-014: WebSocket driver gateway via Redis Pub/Sub, not direct](#adr-014-websocket-driver-gateway-via-redis-pubsub-not-direct)
- [ADR-015: Use BigInt transformer for monetary columns](#adr-015-use-bigint-transformer-for-monetary-columns)
- [ADR-016: Skip TypeScript strict mode in legacy services](#adr-016-skip-typescript-strict-mode-in-legacy-services)
- [ADR-017: Keep duplicate module folders in core-services as dormant](#adr-017-keep-duplicate-module-folders-in-core-services-as-dormant)

---

## ADR-001: Use NestJS TCP transport for inter-service communication

**Date:** 2026-07-28  
**Status:** Accepted

### Context

We needed a communication mechanism between the api-gateway and five backend microservices. Options considered:

1. **HTTP/REST** — Each service exposes HTTP endpoints; gateway uses axios.
2. **NestJS TCP (microservices)** — Each service listens on a TCP port; gateway uses `ClientProxy`.
3. **gRPC** — Strongly-typed protobuf contracts; high performance.
4. **Message queue (RabbitMQ/Kafka)** — Async, event-driven.

### Decision

Use NestJS TCP transport (`@nestjs/microservices` with `Transport.TCP`).

### Rationale

- **Built-in to NestJS** — No extra dependencies; `ClientProxy` is idiomatic.
- **Simpler than gRPC** — No protobuf files to maintain; TypeScript interfaces suffice.
- **Lower latency than HTTP** — No HTTP overhead (headers, parsing).
- **Sufficient for current scale** — Internal traffic only; no need for queue complexity.

### Consequences

**Positive:**
- Easy to set up; `@MessagePattern` is intuitive.
- NestJS handles serialization, error propagation via `RpcException`.
- No external broker dependency (unlike RabbitMQ).

**Negative:**
- Synchronous only; no built-in async/event-driven patterns.
- No built-in retry/circuit-breaker (must implement manually with rxjs `timeout` + `catchError`).
- TCP transport doesn't scale horizontally as easily as a message queue.

**Revisit if:** We need async event-driven flows (e.g., "ride completed" → trigger receipt email + update analytics + notify driver). At that point, migrate to RabbitMQ or Kafka.

---

## ADR-002: Adopt Hexagonal architecture for new modules

**Date:** 2026-07-31  
**Status:** Accepted

### Context

The original codebase (auth, users, wallet) used a flat `controller/service/module/entities` structure. As we added complex domain logic (fare calculation, surge pricing, allocation algorithms), this led to:

- Business logic mixed with infrastructure (NestJS decorators, TypeORM queries).
- Hard to unit test without mocking the entire NestJS DI container.
- Logic couldn't be reused outside NestJS (e.g., in a CLI tool or migration script).

### Decision

New modules (`estimation`, `driver`, `allocation`) follow Hexagonal (Ports & Adapters):

```
domain/           # Pure algorithms + port interfaces (no Nest/DB deps)
application/      # Use cases orchestrating domain + ports
infrastructure/   # Concrete adapters (Redis, Neshan, etc.)
```

### Rationale

- **Testability** — Pure functions like `calculateFare()` and `computeSurgeMultiplier()` can be tested with hundreds of cases in milliseconds, no mocks.
- **Swappability** — Replacing Neshan with Google Maps requires only a new `RoutingPort` adapter; no changes to use case or domain.
- **Inspiration** — The [routex](https://github.com/manishek14/routex) project demonstrated this pattern effectively for a similar problem (warehouse allocation).

### Consequences

**Positive:**
- Domain algorithms are 100% testable in isolation.
- New infrastructure (e.g., PostgreSQL adapter for driver location) can be added without touching domain code.
- Clear separation of concerns; new developers understand modules quickly.

**Negative:**
- More files per module (~8 vs. 4).
- Slight learning curve for developers unfamiliar with Ports & Adapters.
- Inconsistency with legacy modules (auth/users/wallet remain flat).

**Revisit if:** We decide to migrate legacy modules to Hexagonal. High effort, low immediate value — defer until refactor is needed for other reasons.

---

## ADR-003: Use Redis Geo Set for driver location tracking

**Date:** 2026-07-31  
**Status:** Accepted

### Context

We need to track ~1000 concurrent driver locations and query "find drivers within 3km of (lat, lng)" in <10ms. Options:

1. **PostgreSQL with PostGIS** — `geometry(Point, 4326)` + `ST_DWithin`.
2. **Redis Geo Set** — `GEOADD` + `GEORADIUS`.
3. **MongoDB GeoSpatial** — `2dsphere` index.
4. **In-memory grid** — Custom spatial hash.

### Decision

Use **Redis Geo Set** for live driver locations; PostgreSQL stores stable driver profile (rating, vehicle info).

### Rationale

- **Write throughput** — Drivers update location every 5 seconds. PostgreSQL would handle this, but Redis is purpose-built for high-frequency updates.
- **Query latency** — `GEORADIUS` is O(log(N)+M) where M is results count. For 1000 drivers, <1ms.
- **TTL & cleanup** — When a driver goes offline, `ZREM` removes them. If they crash, the entry stays until manual cleanup (acceptable; we can add a TTL sweep job).
- **Already using Redis** — For Pub/Sub and cache. No new dependency.

### Consequences

**Positive:**
- Sub-millisecond nearby queries.
- PostgreSQL isn't burdened with location updates.
- Natural fit with Redis Pub/Sub for driver notifications.

**Negative:**
- **Dual source of truth** — `isOnline` flag in PostgreSQL can drift from Redis Geo Set membership. Mitigated by updating both on location update and offline events.
- **Data loss on Redis crash** — All driver locations lost. Mitigated by: drivers re-report location every 5s; Redis persistence (AOF) can be enabled.
- **No complex spatial queries** — Can't do "drivers within polygon" (only radius). Acceptable for current use case.

**Revisit if:** We need polygon queries (geofencing) or >100k concurrent drivers (shard by region).

---

## ADR-004: Implement ride allocation as Broadcast + First-Accept

**Date:** 2026-07-31  
**Status:** Accepted

### Context

When a rider creates a ride, we need to assign it to a driver. Models considered:

1. **Sequential (Lyft-style)** — Offer to nearest driver; if rejected/timeout in 30s, offer to next nearest.
2. **Broadcast + First-Accept (Uber-style)** — Offer to N nearest drivers simultaneously; first to accept wins.
3. **User Choice** — Offer to multiple; rider chooses.
4. **Auto-assign** — System picks best driver automatically (no driver agency).

### Decision

Implement **Broadcast + First-Accept**.

### Rationale

- **Lower wait time** — All nearby drivers see the offer immediately; first interested driver accepts.
- **Driver agency** — Drivers can choose to accept or ignore; no forced assignment.
- **Simpler than sequential** — No state machine for "currently offering to driver X, timeout in 30s, move to Y".
- **Industry standard** — Uber and most ride-hailing apps use this model.

### Consequences

**Positive:**
- Fast allocation (typically <5 seconds).
- Simple to reason about: broadcast → first accept wins.

**Negative:**
- **"Sniper" problem** — Drivers who accept fastest (not necessarily closest) win. Mitigated by limiting broadcast to N nearest.
- **Offer flood** — During low demand, drivers get many offers they ignore. Mitigated by 30-second offer TTL.
- **No fallback** — If no driver accepts in 30s, ride stays in REQUESTED. Future: auto-expand radius or sequential fallback.

**Revisit if:** We want to add sequential fallback or weighted driver selection (e.g., prefer drivers with higher rating).

---

## ADR-005: Use Redis SET NX EX for atomic allocation acquire

**Date:** 2026-07-31  
**Status:** Accepted

### Context

In Broadcast + First-Accept, multiple drivers may call `accept` simultaneously. We need an atomic primitive to ensure only one wins. Options:

1. **PostgreSQL `SELECT FOR UPDATE`** — Lock the ride row; first transaction commits, others see `ACCEPTED`.
2. **Redis `SET NX EX`** — Atomic set-if-not-exists with TTL.
3. **Distributed lock (Redlock)** — More complex; overkill for single-region.
4. **Optimistic concurrency** — Version column on ride; CAS loop.

### Decision

Use **Redis `SET NX EX`**.

### Rationale

- **O(1) atomic operation** — Redis serializes the command; no race possible.
- **Sub-millisecond latency** — vs. PostgreSQL's row lock (5-20ms with network).
- **Auto-expiring** — `EX 86400` ensures lock releases after 24h even if service crashes.
- **No DB contention** — Allocation doesn't block ride queries.

### Consequences

**Positive:**
- Race-safe even with 100 concurrent accepts.
- Fast; no DB round-trip for the acquire.
- Clean rollback path (`releaseAllocation` deletes the key).

**Negative:**
- **Redis is SPOF** — If Redis is down, allocation fails entirely. Mitigated by Redis Sentinel/Cluster in production.
- **Dual-write complexity** — Allocation state in Redis; ride status in PostgreSQL. If the accept call succeeds in Redis but fails to update PostgreSQL (e.g., ride not found), we must release the Redis lock. Handled in `AcceptRideUseCase`.

**Revisit if:** We need multi-region allocation (Redlock) or stronger consistency guarantees.

---

## ADR-006: Use Neshan API for routing instead of OSRM or Google Maps

**Date:** 2026-07-31  
**Status:** Accepted

### Context

Fare estimation requires real road distance and travel time between two points in Iran. Options:

1. **OSRM self-hosted** — Free, unlimited; requires downloading OSM data for Iran.
2. **Google Maps Distance Matrix** — Most accurate; $5 per 1000 requests.
3. **Mapbox API** — Free tier 100k/month; good accuracy.
4. **Neshan API** — Iranian; free tier; local road knowledge.

### Decision

Use **Neshan API** (`https://api.neshan.org/v2/direction`).

### Rationale

- **Iran-specific** — Better knowledge of local roads, traffic patterns, Persian street names.
- **Free tier** — Sufficient for development and low-volume production.
- **No infrastructure** — No OSRM server to maintain.
- **Persian-language support** — Instructions and addresses in Persian, matching our user base.

### Consequences

**Positive:**
- Accurate routing for Iranian cities.
- No infrastructure overhead.
- Persian-language outputs.

**Negative:**
- **Vendor lock-in** — Switching requires a new `RoutingPort` adapter (mitigated by Hexagonal architecture).
- **Rate limits** — Free tier has limits; may need paid plan at scale.
- **Single-region** — Neshan only works for Iran. If we expand, need multi-provider routing.

**Fallback:** If Neshan API is unavailable, `NeshanRoutingAdapter` falls back to haversine distance with 30 km/h average speed estimate. Less accurate but keeps estimation working.

**Revisit if:** We expand beyond Iran or need >100k requests/day.

---

## ADR-007: Separate Wallet (core) from Payment (payment-service)

**Date:** 2026-07-30  
**Status:** Accepted

### Context

We have two money-related concepts:
- **Wallet** — Prepaid stored value; users deposit/withdraw/transfer.
- **Payment** — External gateway transaction (Zibal/Mellat).

Should they be in one service or two?

### Decision

**Separate services**: Wallet in `core-services`, Payment in `payment-services`.

### Rationale

- **Different change frequencies** — Payment gateways change APIs, add providers, etc. Wallet logic is stable.
- **Different compliance** — Payment has PCI/Mellat compliance; wallet is internal.
- **Different scaling** — Payment has low volume (one per order); wallet has high volume (multiple transactions per ride).
- **Single responsibility** — Each service has one job.

### Consequences

**Positive:**
- Payment provider changes don't risk wallet stability.
- Can scale wallet independently.

**Negative:**
- **Cross-service transaction** — Wallet charge flow: `wallet_charge` → `payment_create` → gateway → `payment_verify` → `wallet_charge_confirm`. If any step fails, partial state. Mitigated by idempotent `confirmChargeWallet`.

**Revisit if:** We want a Saga pattern for distributed transactions. Currently, the idempotent callback approach is sufficient.

---

## ADR-008: Use pessimistic locking for wallet transactions

**Date:** 2026-07-29  
**Status:** Accepted

### Context

Concurrent wallet transactions (e.g., user pays for ride + food simultaneously) can cause race conditions:

```
T1: read balance=100, withdraw 80 → write balance=20
T2: read balance=100, withdraw 70 → write balance=30 (BUG: should be -50 or rejected)
```

### Decision

Use **pessimistic_write locking** (`SELECT ... FOR UPDATE`) within a transaction.

### Rationale

- **Simple** — One lock, no retry logic.
- **Correct** — Prevents concurrent reads; second transaction waits.
- **TypeORM support** — `.setLock('pessimistic_write')` is built-in.

### Alternatives considered

- **Optimistic concurrency** (version column) — Requires retry on conflict; harder to reason about.
- **Application-level mutex** — Doesn't work across multiple service instances.
- **Redis distributed lock** — Overkill for single-row consistency.

### Consequences

**Positive:**
- Strong consistency; no race conditions.
- Simple implementation.

**Negative:**
- **Deadlock risk** — If two transactions lock different wallets in opposite order. Mitigated by always locking source wallet first, then target (in transfer).
- **Reduced throughput** — Concurrent transactions on the same wallet serialize. Acceptable since per-user wallet contention is low.

**Revisit if:** We see lock contention spikes (unlikely at current scale).

---

## ADR-009: Use Bull queue for SMS and payment lifecycle jobs

**Date:** 2026-07-29  
**Status:** Accepted

### Context

SMS sending and payment lifecycle events need:
- Retry on failure (SMS gateway may be temporarily down).
- Background processing (don't block the request).
- Scheduled jobs (cleanup expired payments hourly).

### Decision

Use **Bull** (Redis-backed queue) via `@nestjs/bull`.

### Rationale

- **NestJS integration** — `@nestjs/bull` provides decorators (`@Processor`, `@Process`).
- **Retry/backoff** — Built-in; configurable per job.
- **Scheduled jobs** — `@nestjs/schedule` integration or Bull's `repeat`.
- **Already using Redis** — No new dependency.

### Consequences

**Positive:**
- SMS sending retries automatically (5 attempts, 5s backoff).
- Payment cleanup runs hourly without cron.
- Failed jobs visible in Bull dashboard (if added).

**Negative:**
- **Redis dependency** — If Redis is down, jobs aren't processed. Mitigated by Redis persistence.
- **Job lifecycle complexity** — Need to handle `completed`/`failed`/`delayed` states.

**Revisit if:** We need job priorities, rate limiting, or complex workflows (Bull supports these, just not yet used).

---

## ADR-010: Support both Zibal and Mellat payment gateways

**Date:** 2026-07-30  
**Status:** Accepted

### Context

Iranian payment ecosystem has two main gateway types:
- **Modern REST APIs** (Zibal, NextPay) — JSON, easy to integrate.
- **Legacy SOAP APIs** (Mellat/Behpardakht, Melli) — SOAP, complex but widely used by banks.

Users may have accounts with either; some merchants require specific gateways.

### Decision

Support **both Zibal (REST) and Mellat (SOAP)** via a Strategy pattern.

### Rationale

- **User choice** — Let users/merchants pick their preferred gateway.
- **Redundancy** — If one gateway is down, switch to the other.
- **Market coverage** — Mellat has large market share; can't ignore.

### Consequences

**Positive:**
- Flexibility for users and merchants.
- Clean adapter pattern; adding a third gateway is straightforward.

**Negative:**
- **Twice the integration surface** — Two adapters to maintain.
- **Different verify flows** — Zibal uses `trackId`; Mellat uses `saleOrderId` + `saleReferenceId`. API gateway must handle both in `/payment/verify`.
- **SOAP dependency** — `soap` npm package adds bundle size and has quirky behavior.

**Revisit if:** A gateway's API changes or we add a third (e.g., NextPay).

---

## ADR-011: Make ride creation resilient to payment-service failures

**Date:** 2026-07-31  
**Status:** Accepted

### Context

`TaxiService.createRide()` calls `payment_create` after saving the ride. If payment-service is down, should the ride creation fail?

### Decision

**Continue without payment** if payment-service is unavailable (5s timeout + fallback to `null`).

### Rationale

- **User experience** — Rider wants their ride confirmed immediately. Failing the entire request because payment is down is worse than creating a ride without payment.
- **Recovery path** — Payment can be initiated later via `/payment/create` with the ride ID.
- **Payment is optional** — Some rides may be cash-to-driver; not all require prepayment.

### Consequences

**Positive:**
- Higher ride creation success rate.
- Better UX during payment-service outages.

**Negative:**
- **Unpaid rides** — Ride exists without payment record. Need a reconciliation job to detect and handle these.
- **Hidden failures** — Payment failures are logged but not surfaced to user. Need monitoring/alerting.

**Revisit if:** We decide all rides must have prepayment (cash rides handled differently).

---

## ADR-012: Use object-cmd patterns for food and installment services

**Date:** 2026-07-30  
**Status:** Accepted (with regret)

### Context

Legacy services (core, taxi) use string patterns: `'ride_create'`, `'users_find_by_id'`. Newer services (food, installment) use object patterns: `{ cmd: 'food_create_order' }`.

### Decision

Keep the inconsistency; don't refactor legacy services.

### Rationale

- **Low impact** — NestJS matches both patterns correctly via JSON serialization.
- **High refactor cost** — Changing pattern names in legacy services would break the api-gateway and require coordinated deployment.
- **Object patterns are more future-proof** — Can add metadata: `{ cmd: '...', version: 2 }`.

### Consequences

**Positive:**
- No breaking changes to existing services.

**Negative:**
- **Inconsistency** — Two pattern styles in one codebase.
- **Cognitive load** — Developers must remember which services use which style.

**Revisit if:** We do a major version bump and can coordinate gateway + service deployments.

---

## ADR-013: Last installment absorbs rounding residual

**Date:** 2026-07-31  
**Status:** Accepted

### Context

For a 3-month plan of 100 IRR, `monthlyAmount = 33.33`. Three payments of 33.33 = 99.99, not 100. Where does the 0.01 go?

### Decision

**Last installment absorbs the residual**: `lastPaymentAmount = totalAmount - sum(previousPayments)`.

### Rationale

- **Exact total** — `sum(payments) === totalAmount` always.
- **Fair** — The residual (typically <1 IRR) is negligible; assigning it to the last payment is arbitrary but consistent.
- **Simple** — No need for rounding rules or proportional distribution.

### Implementation

```typescript
for (let i = 1; i <= plan.months; i++) {
  const amount =
    i === plan.months
      ? Number(remaining.toFixed(2))  // last payment: whatever's left
      : Number(baseMonthly.toFixed(2));
  remaining -= amount;
  // ...
}
```

### Consequences

**Positive:**
- Accounting reconciliation: `sum(payments) === plan.totalAmount` exactly.
- No floating-point drift.

**Negative:**
- **Last payment may differ slightly** — User expecting 33.33 sees 33.34. Documented in UI.

**Revisit if:** We need equal payments for regulatory reasons (consumer protection laws).

---

## ADR-014: WebSocket driver gateway via Redis Pub/Sub, not direct

**Date:** 2026-07-31  
**Status:** Accepted

### Context

Drivers need real-time ride offers. The WebSocket gateway could be:
1. **In taxi-service** — Direct connection from drivers to taxi-service.
2. **In api-gateway** — Drivers connect to gateway; gateway subscribes to Redis Pub/Sub from taxi-service.

### Decision

**api-gateway hosts WebSocket; taxi-service publishes to Redis Pub/Sub.**

### Rationale

- **Single internet-facing service** — Only api-gateway is exposed; taxi-service is internal-only.
- **JWT auth at gateway** — Gateway already validates JWT; can extend to WebSocket.
- **Decoupling** — taxi-service doesn't know about WebSocket connections; it just publishes.
- **Scalability** — Multiple gateway instances subscribe to Redis; Socket.IO Redis adapter handles cross-instance broadcast.

### Consequences

**Positive:**
- Clear separation: gateway = client-facing, taxi-service = business logic.
- Can scale gateway horizontally without taxi-service changes.

**Negative:**
- **Extra hop** — taxi-service → Redis → gateway → driver (vs. direct taxi-service → driver).
- **Redis dependency** — Pub/Sub doesn't buffer messages; if gateway is down during publish, offer is lost. Mitigated by offer TTL and driver re-query.

**Revisit if:** We need ultra-low-latency offers (<50ms). Direct WebSocket from taxi-service would save one hop.

---

## ADR-015: Use BigInt transformer for monetary columns

**Date:** 2026-07-31  
**Status:** Accepted

### Context

PostgreSQL `bigint` columns return values as **strings** (because JavaScript numbers can't safely represent values > 2^53). But our TypeScript code expects `number` for arithmetic.

### Decision

Use a **`ValueTransformer`** (`BigIntToNumberTransformer`) on monetary columns.

### Rationale

- **Type safety** — TypeScript sees `number`; runtime gets `number`.
- **No manual parsing** — Code like `wallet.balance += 100` works without `parseInt`.
- **Consistent** — All monetary columns use the same transformer.

### Implementation

```typescript
export const BigIntToNumberTransformer: ValueTransformer = {
  to: (value: number | null) => value === null ? null : String(value),
  from: (value: string | number | null) => {
    if (value === null || value === undefined) return null;
    const num = typeof value === 'number' ? value : Number(value);
    return Number.isNaN(num) ? null : num;
  },
};
```

### Consequences

**Positive:**
- Clean TypeScript code; no `parseInt` everywhere.
- Arithmetic works as expected.

**Negative:**
- **Precision loss for huge values** — Values > 2^53 lose precision. Acceptable for IRR (Iranian Rial) since 2^53 IRR ≈ 90 billion USD.
- **Easy to forget** — New columns must remember to add the transformer. Mitigated by code review.

**Revisit if:** We add a currency with hyperinflation (e.g., Zimbabwean Dollar) where values could exceed 2^53.

---

## ADR-016: Skip TypeScript strict mode in legacy services

**Date:** 2026-07-28  
**Status:** Accepted (technical debt)

### Context

Legacy services (core, taxi) have `"strict": false` in `tsconfig.json`. Newer code added strict-mode patterns (explicit null checks, no implicit any) but the global setting remains off.

### Decision

Keep `strict: false` in legacy services; new modules follow strict conventions manually.

### Rationale

- **Migration cost** — Enabling strict mode would surface hundreds of errors in existing code.
- **Risk** — Mass-fixing strict errors could introduce bugs.
- **Time** — Team prioritized feature delivery over type safety refactor.

### Consequences

**Positive:**
- No immediate refactoring needed.

**Negative:**
- **Type errors slip through** — `any` types, implicit nulls.
- **Inconsistency** — New code is strict-friendly; legacy code isn't.

**Revisit if:** We allocate a sprint for strict-mode migration. High value, low urgency.

---

## ADR-017: Keep duplicate module folders in core-services as dormant

**Date:** 2026-07-31  
**Status:** Accepted (temporary)

### Context

`core-services/src/modules/` contains duplicate folders for `taxi/`, `Driver/` (capital D), `allocation/`, `estimation/` — copies of code that actually runs in `taxi-services`. These folders are **not registered** in core-services' `AppModule`, so their `@MessagePattern` handlers are dormant.

### Decision

**Leave them as dormant code**; don't delete yet.

### Rationale

- **Unclear origin** — Likely a copy-paste artifact during development. Deleting risks removing something needed.
- **No runtime impact** — Unregistered modules don't handle messages.
- **Cleanup needed** — Should be deleted in a separate cleanup PR with testing.

### Consequences

**Positive:**
- No immediate risk.

**Negative:**
- **Confusion** — New developers may think core-services handles ride patterns.
- **Code bloat** — ~30 extra files in core-services.
- **Search noise** — Grep for `ride_create` returns hits in both core-services and taxi-services.

**Revisit:** Delete in next cleanup sprint. Verify no imports reference these folders.

---

## Summary

| ADR | Decision | Status |
|---|---|---|
| 001 | NestJS TCP transport | Accepted |
| 002 | Hexagonal for new modules | Accepted |
| 003 | Redis Geo Set for drivers | Accepted |
| 004 | Broadcast + First-Accept | Accepted |
| 005 | Redis SET NX EX for atomicity | Accepted |
| 006 | Neshan API for routing | Accepted |
| 007 | Separate Wallet from Payment | Accepted |
| 008 | Pessimistic locking for wallet | Accepted |
| 009 | Bull queue for async jobs | Accepted |
| 010 | Support Zibal + Mellat | Accepted |
| 011 | Resilient ride creation | Accepted |
| 012 | Object-cmd patterns (food/installment) | Accepted (regret) |
| 013 | Last installment absorbs residual | Accepted |
| 014 | WebSocket via Redis Pub/Sub | Accepted |
| 015 | BigInt transformer for money | Accepted |
| 016 | Skip strict mode (legacy) | Accepted (debt) |
| 017 | Dormant duplicate folders | Accepted (temporary) |

---

For architecture details, see [DESIGN.md](./DESIGN.md).  
For test strategy, see [TESTING.md](./TESTING.md).
