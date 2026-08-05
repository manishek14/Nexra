# ne365 — Multi-Service Ride, Food, Payment & Installment Platform

> A NestJS 11 microservices platform for an Iranian super-app: ride-hailing (taxi), food delivery, payment gateway integration (Zibal + Mellat), and BNPL installments — all behind a single HTTP/WebSocket API gateway.

[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![NestJS](https://img.shields.io/badge/NestJS-11-e0234e?logo=nestjs&logoColor=white)](https://nestjs.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Redis](https://img.shields.io/badge/Redis-7-dc382d?logo=redis&logoColor=white)](https://redis.io/)
[![License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

---

## 📑 Table of Contents

- [Overview](#overview)
- [Services](#services)
- [Architecture](#architecture)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Quick Start](#quick-start)
- [Configuration](#configuration)
- [API Reference](#api-reference)
- [Testing](#testing)
- [Project Structure](#project-structure)
- [Roadmap](#roadmap)
- [License](#license)

---

## 🎯 Overview

**ne365** is a multi-service backend platform designed as the foundation for an Iranian super-app. It exposes a single HTTP entry point — `api-gateway` — that fans out to five specialized microservices over NestJS TCP transport. Each microservice owns its own PostgreSQL database and is independently deployable.

The platform currently supports:
- 🚕 **Ride-hailing** — create rides, estimate fares with real Iranian routing (Neshan API), broadcast offers to nearby drivers, accept rides with race-safe semantics, complete/cancel.
- 🍔 **Food delivery** — restaurants, menu items, order calculation, status workflow.
- 💳 **Payments** — Zibal (REST) and Mellat/Behpardakht (SOAP) Iranian payment gateways, with refund and idempotent verify.
- 💰 **Wallet** — prepaid wallet with deposit/withdraw/transfer (pessimistic locking), charge via payment gateway.
- 📅 **Installments (BNPL)** — request installment plans, approve/reject workflow, monthly payment schedule, per-installment payment via wallet.
- 🔐 **Auth** — JWT access + refresh tokens, OTP login (SMS via sms.ir), role-based access control.
- 📡 **Real-time** — WebSocket gateway for driver ride-offer push.

---

## 🛠 Services

| Service | Port | Transport | Role |
|---|---|---|---|
| **api-gateway** | HTTP 3000 | HTTP + WebSocket | Single entry point; JWT auth, validation, RPC fan-out |
| **core-services** | TCP 4000 | NestJS TCP | Users, Auth, Wallet, SMS/OTP |
| **taxi-services** | TCP 4001 | NestJS TCP | Rides, Estimation (Neshan), Drivers (Redis Geo), Allocation (First-Accept) |
| **food-services** | TCP 4002 | NestJS TCP | Restaurants, Menu, Orders |
| **payment-services** | TCP 4003 | NestJS TCP | Zibal + Mellat payment orchestration, Bull queue |
| **installment-services** | TCP 4004 | NestJS TCP | BNPL plan requests, approval workflow, payments |

Each service has its own `.env`, `package.json`, and PostgreSQL database. They communicate exclusively over TCP message patterns (string patterns for `auth_*`, `users_*`, `wallet_*`, `ride_*`, etc.; object `{cmd: '...'}` patterns for `food_*` and `installment_*`).

---

## 🏗 Architecture

```
                      ┌──────────────────────────────────────────────┐
                      │              Clients (Web / Mobile)          │
                      └──────────┬───────────────────────┬───────────┘
                                 │ HTTP (REST)           │ WebSocket
                                 ▼                       ▼
                      ┌──────────────────────────────────────────────┐
                      │              api-gateway :3000               │
                      │  - JWT auth (passport-jwt)                   │
                      │  - ValidationPipe (class-validator)          │
                      │  - RpcExceptionFilter                       │
                      │  - DriverGateway (Socket.IO + Redis Pub/Sub) │
                      └──┬──────┬──────┬──────┬──────┬──────┬────────┘
                         │      │      │      │      │      │
            TCP          ▼      ▼      ▼      ▼      ▼      ▼
        ┌──────────┐  ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────────┐
        │  core    │  │  taxi  │ │  food  │ │payment │ │install │ │   Redis    │
        │ :4000    │  │ :4001  │ │ :4002  │ │ :4003  │ │ :4004  │ │  :6379     │
        │          │  │        │ │        │ │        │ │        │ │            │
        │ Users    │  │ Rides  │ │Restaurs│ │ Zibal  │ │ Plans  │ │ Geo Set    │
        │ Auth     │  │ Estim. │ │ Orders │ │ Mellat │ │ Paymnts│ │ Pub/Sub    │
        │ Wallet   │  │ Driver │ │  Menu  │ │ Refund │ │ Approv │ │ Cache      │
        │ SMS/OTP  │  │ Alloc. │ │        │ │        │ │        │ │            │
        └────┬─────┘  └────┬───┘ └────┬───┘ └────┬───┘ └────┬───┘ └────────────┘
             │             │          │          │          │
             ▼             ▼          ▼          ▼          ▼
        ┌──────────┐  ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐
        │PostgreSQL│  │Postgres│ │Postgres│ │Postgres│ │Postgres│
        │core_db   │  │taxi_db │ │food_db │ │pay_db  │ │inst_db │
        └──────────┘  └────────┘ └────────┘ └────────┘ └────────┘
```

For a deeper architectural dive, see [DESIGN.md](./DESIGN.md).

---

## ✨ Features

### Ride-Hailing
- **Fare Estimation** — real distance/time via Neshan Maps API; surge pricing based on regional demand (active requests / online drivers ratio).
- **Driver Allocation** — Broadcast + First-Accept model: ride offer pushed to up to N nearest drivers via Redis Pub/Sub → WebSocket; first driver to `accept` wins atomically (Redis `SET NX EX`).
- **Ride Lifecycle** — `REQUESTED → ACCEPTED → STARTED → COMPLETED` (or `CANCELLED`).
- **Driver Location Tracking** — Redis Geo Set (`GEOADD`/`GEORADIUS`) for sub-millisecond nearby queries; PostgreSQL stores stable driver profile (rating, vehicle info, license).

### Food Delivery
- Restaurant + menu management with `isActive`/`isAvailable` flags.
- Order preview (calculate total) without persisting, then create with `PENDING` status.
- Status workflow: `PENDING → PREPARING → DELIVERED` (or `CANCELLED`).
- Wallet integration: balance check + atomic withdraw before order creation.

### Payments
- **Two Iranian gateways**: Zibal (REST, modern) and Mellat/Behpardakht (SOAP, legacy).
- **Idempotent verify**: re-verifying an already-PAID payment returns success without re-calling the gateway.
- **Refund flow**: only PAID payments can be refunded; marks as REFUNDED on success.
- **Bull queue** for async lifecycle jobs (cleanup-expired runs hourly).
- **Test mode** for Mellat via `MELLAT_TEST_MODE=true` (uses `sandbox.banktest.ir`).

### Wallet
- Per-user wallet with `isActive` flag (admin can freeze).
- Three transaction types: `DEPOSIT`, `WITHDRAW`, `TRANSFER` (to another user).
- **Pessimistic locking** (`setLock('pessimistic_write')`) to prevent race conditions on concurrent transactions.
- Version column for optimistic concurrency check.
- Charge wallet via payment gateway → idempotent `confirmChargeWallet` callback.

### Installments (BNPL)
- User requests a plan with `totalAmount` + `months` → `PENDING` status.
- Admin approves → `ACTIVE` status; N `InstallmentPayment` rows generated with due dates via `date-fns/addMonths`.
- Last installment absorbs rounding residual so `sum(payments) === totalAmount` exactly.
- User pays each installment via wallet (atomic withdraw + mark PAID).
- When all installments paid → plan auto-transitions to `COMPLETED`.

### Auth & Security
- JWT access tokens (15 min) + refresh tokens (30 days) stored in PostgreSQL + Redis.
- OTP login via sms.ir (6-digit code, 2-minute TTL in Redis).
- Role-based access: `USER`, `DRIVER`, `COURIER`, `VENDOR`, `ADMIN`, `SUPER_ADMIN`, `SUPPORT`, `FINANCE`, `AUDITOR`.
- `@Public()` decorator for unauthenticated endpoints (register, login, OTP, fare estimation).

### Real-Time
- WebSocket namespace `/driver` for driver ride-offer push.
- api-gateway subscribes to Redis Pub/Sub channels `driver:offer:*` and forwards to socket rooms `driver:<driverId>`.
- Drivers emit `update_location` via socket (acknowledgement-only; actual update via HTTP for validation).

---

## 🧱 Tech Stack

| Layer | Technology |
|---|---|
| Language | TypeScript 5.7 |
| Framework | NestJS 11 |
| Database | PostgreSQL 16 |
| ORM | TypeORM 0.3 |
| Cache/Pub-Sub/Geo | Redis 7 (ioredis) |
| Message Transport | NestJS TCP (microservices) |
| Real-time | Socket.IO 4 (server + client) |
| Auth | Passport-JWT, bcrypt |
| Payment | Zibal (REST/axios), Mellat (SOAP) |
| SMS | sms.ir (axios), Bull queue |
| Routing | Neshan Maps API v2 |
| Validation | class-validator + class-transformer |
| Testing | Jest 30, supertest, ts-jest |

---

## ✅ Prerequisites

- **Node.js** ≥ 20 (tested on 24)
- **pnpm** ≥ 9 (recommended) or npm ≥ 10
- **PostgreSQL** ≥ 14 (16 recommended)
- **Redis** ≥ 6 (7 recommended)
- **Neshan API key** — get one free at [platform.neshan.org](https://platform.neshan.org)
- **sms.ir API key** — get one at [sms.ir](https://sms.ir) (optional; only needed for OTP)
- **Zibal merchant code** — for payment (optional; sandbox works without real code)
- **Mellat terminal credentials** — for Mellat payment (optional; sandbox via `banktest.ir`)

---

## 🚀 Quick Start

### 1. Clone & install dependencies

```bash
git clone https://github.com/manishek14/Nexra.git
cd Nexra

# Install each service's dependencies
for svc in api-gateway core-services taxi-services food-services payment-services installment-services; do
  cd "$svc"
  pnpm install
  cd ..
done
```

### 2. Start PostgreSQL & Redis

```bash
# PostgreSQL (creates 5 databases)
docker run -d --name postgres -p 5432:5432 \
  -e POSTGRES_PASSWORD=your_password \
  postgres:16-alpine

# Create databases
psql -U postgres -h localhost -c "CREATE DATABASE core_service;"
psql -U postgres -h localhost -c "CREATE DATABASE taxi_service;"
psql -U postgres -h localhost -c "CREATE DATABASE food_service;"
psql -U postgres -h localhost -c "CREATE DATABASE payment_service;"
psql -U postgres -h localhost -c "CREATE DATABASE installment_service;"

# Redis
docker run -d --name redis -p 6379:6379 redis:7-alpine
```

### 3. Configure environment

Each service has a `.env` file. Update at minimum:
- `*_DB_PASSWORD` in all services (match your PostgreSQL password)
- `NESHAN_API_KEY` in `taxi-services/.env`
- `SMS_IR_API_KEY` in `core-services/.env` (optional)
- `ZIBAL_MERCHANT_CODE` and `MELLAT_*` in `payment-services/.env` (optional for sandbox)

### 4. Start services (in separate terminals)

```bash
# Terminal 1 — core-services (must start first; others depend on it)
cd core-services && pnpm run start:dev

# Terminal 2 — taxi-services
cd taxi-services && pnpm run start:dev

# Terminal 3 — food-services
cd food-services && pnpm run start:dev

# Terminal 4 — payment-services
cd payment-services && pnpm run start:dev

# Terminal 5 — installment-services
cd installment-services && pnpm run start:dev

# Terminal 6 — api-gateway (start last)
cd api-gateway && pnpm run start:dev
```

### 5. Smoke test

```bash
# Register a user
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"mobile":"09123456789","password":"123456"}'

# Estimate a fare (Tehran: Azadi → Tajrish)
curl -X POST http://localhost:3000/estimation/fare \
  -H "Content-Type: application/json" \
  -d '{
    "pickup": {"lat": 35.7006, "lng": 51.3499},
    "dropoff": {"lat": 35.7566, "lng": 51.4133},
    "vehicleType": "ECONOMY"
  }'
```

---

## ⚙️ Configuration

Each service reads its own `.env`. Key variables per service:

### api-gateway
```env
GATEWAY_PORT=3000
CORE_SERVICE_HOST=127.0.0.1     CORE_SERVICE_PORT=4000
TAXI_SERVICE_HOST=127.0.0.1     TAXI_SERVICE_PORT=4001
FOOD_SERVICE_HOST=127.0.0.1     FOOD_SERVICE_PORT=4002
PAYMENT_SERVICE_HOST=127.0.0.1  PAYMENT_SERVICE_PORT=4003
INSTALLMENT_SERVICE_HOST=127.0.0.1  INSTALLMENT_SERVICE_PORT=4004
REDIS_URL=redis://localhost:6379
JWT_ACCESS_TOKEN_SECRET_KEY=...
JWT_REFRESH_TOKEN_SECRET_KEY=...
```

### taxi-services
```env
TAXI_HOST=127.0.0.1  TAXI_PORT=4001
TAXI_DB_HOST=localhost  TAXI_DB_PORT=5432  ...
CORE_SERVICE_HOST=127.0.0.1  CORE_SERVICE_PORT=4000
PAYMENT_SERVICE_HOST=127.0.0.1  PAYMENT_SERVICE_PORT=4003
REDIS_URL=redis://localhost:6379
NESHAN_API_KEY=service.xxx
```

See each service's `.env` file for the complete list.

---

## 📡 API Reference

### Authentication
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | Public | Register with mobile + password |
| POST | `/auth/login` | Public | Login with mobile + password |
| POST | `/auth/refresh-token` | Public | Refresh access token |
| POST | `/auth/request-otp` | Public | Request OTP via SMS |
| POST | `/auth/verify-otp` | Public | Verify OTP and login (auto-registers new users) |
| POST | `/auth/logout` | JWT | Logout from current device |
| POST | `/auth/logout-all` | JWT | Logout from all devices |

### Users
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/users` | JWT | Create user (admin) |
| GET | `/users` | JWT + ADMIN | List all users |
| GET | `/users/:id` | JWT | Get user by ID |
| GET | `/users/phone/:phone` | JWT | Get user by phone |
| GET | `/users/email/:email` | JWT | Get user by email |
| PUT | `/users/:id` | JWT | Update user |
| PATCH | `/users/:id/partial` | JWT | Partial update |

### Wallet
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/wallet/create` | JWT | Create wallet for user |
| GET | `/wallet/:userId` | JWT | Get wallet balance |
| POST | `/wallet/transaction` | JWT | Deposit / withdraw / transfer |
| GET | `/wallet/:userId/history` | JWT | Transaction history |
| POST | `/wallet/charge` | JWT | Charge wallet via payment gateway |
| POST | `/wallet/charge/confirm` | Public | Payment gateway callback (idempotent) |
| PATCH | `/wallet/:userId/deactivate` | JWT | Freeze wallet |
| PATCH | `/wallet/:userId/activate` | JWT | Unfreeze wallet |

### Rides
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/rides` | Public | Create ride |
| GET | `/rides/user/:userId` | JWT | List user's rides |
| GET | `/rides/:rideId` | JWT | Get ride by ID |
| PATCH | `/rides/:rideId` | JWT | Update ride |
| PATCH | `/rides/:rideId/complete` | JWT | Complete ride |
| PATCH | `/rides/:rideId/cancel` | JWT | Cancel ride |

### Estimation
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/estimation/fare` | Public | Estimate fare with real routing |

### Drivers
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/drivers/register` | JWT | Register as driver |
| PATCH | `/drivers/:driverId/location` | JWT | Update live location |
| PATCH | `/drivers/:driverId/offline` | JWT | Go offline |
| GET | `/drivers/nearby` | Public | Find nearby drivers |

### Allocation
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/allocation/rides/:rideId/broadcast` | JWT | Broadcast ride to nearby drivers |
| PATCH | `/allocation/rides/:rideId/accept` | JWT | Driver accepts ride (First-Accept) |

### Food
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/food/restaurants` | JWT | List restaurants |
| GET | `/food/restaurants/:id` | JWT | Get restaurant |
| POST | `/food/restaurants` | JWT | Create restaurant |
| GET | `/food/restaurants/:id/menu` | JWT | Get menu |
| POST | `/food/restaurants/:id/menu` | JWT | Add menu item |
| POST | `/food/orders/preview` | JWT | Preview order total |
| POST | `/food/orders` | JWT | Create order (auto wallet withdraw) |
| GET | `/food/orders/:id` | JWT | Get order |
| GET | `/food/users/:userId/orders` | JWT | List user's orders |
| PATCH | `/food/orders/:id/status` | JWT | Update order status |

### Payment
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/payment/create` | JWT | Create payment request |
| GET | `/payment/verify` | Public | Payment gateway callback (auto-detects provider) |
| POST | `/payment/refund` | JWT | Refund a PAID payment |

### Installments
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/installments/requests` | JWT | Create installment plan request |
| GET | `/installments/users/:userId/plans` | JWT | List user's plans |
| GET | `/installments/plans/:id` | JWT | Get plan details |
| PATCH | `/installments/plans/:id/approve` | JWT + ADMIN | Approve plan (generates payment schedule) |
| PATCH | `/installments/plans/:id/reject` | JWT + ADMIN | Reject plan |
| POST | `/installments/payments/:id/pay` | JWT | Pay an installment (auto wallet withdraw) |

### WebSocket
| Namespace | Event | Direction | Description |
|---|---|---|---|
| `/driver` | `ride_offer` | Server → Client | New ride offer (driver has 30s to accept) |
| `/driver` | `ride_offer_closed` | Server → Client | Offer closed (another driver won) |
| `/driver` | `update_location` | Client → Server | Driver location update (ack-only) |

---

## 🧪 Testing

The project includes unit tests for domain algorithms, use cases, and services, plus end-to-end tests for HTTP and TCP flows.

```bash
# Run all tests in a service
cd taxi-services && pnpm test

# With coverage
pnpm test:cov

# E2E tests only
pnpm test:e2e
```

For the complete testing strategy, see [TESTING.md](./TESTING.md).

---

## 📁 Project Structure

```
ne365- (microservice)/
├── api-gateway/                  # HTTP + WebSocket entry point
│   ├── src/
│   │   ├── allocation/           # Broadcast + Accept endpoints
│   │   ├── core/                 # Auth, Users, Wallet, SMS controllers + JWT guard
│   │   ├── driver/               # Driver registration + location endpoints
│   │   ├── estimation/           # Fare estimation endpoint
│   │   ├── food/                 # Food ordering endpoints
│   │   ├── installment/          # BNPL endpoints
│   │   ├── payment/              # Payment endpoints
│   │   ├── realtime/             # WebSocket driver gateway + Redis subscriber
│   │   └── taxi/                 # Rides endpoints
│   └── test/e2e/                 # HTTP e2e tests (supertest)
├── core-services/                # Users, Auth, Wallet, SMS (TCP :4000)
├── taxi-services/                # Rides, Estimation, Driver, Allocation (TCP :4001)
├── food-services/                # Restaurants, Orders (TCP :4002)
├── payment-services/             # Zibal + Mellat payments (TCP :4003)
├── installment-services/         # BNPL plans + payments (TCP :4004)
├── DESIGN.md                     # Architecture deep-dive
├── ENGINEERING_DECISIONS.md      # ADRs (Architecture Decision Records)
├── TESTING.md                    # Test strategy + coverage
└── README.md                     # This file
```

Each service follows a Hexagonal (Ports & Adapters) structure for the newer modules:

```
src/modules/<feature>/
  domain/                 # Pure algorithms + port interfaces (no Nest/DB deps)
    ports/                # Interfaces that infrastructure must implement
    *.algorithm.ts        # Pure functions (e.g., fare calculation)
  application/            # Use cases that orchestrate domain + ports
  infrastructure/         # Concrete adapters (Redis, Neshan, Zibal, etc.)
  dto/                    # Input validation (class-validator)
  entities/               # TypeORM entities (where applicable)
  *.controller.ts         # TCP @MessagePattern handlers
  *.module.ts             # DI registration
```

---

## 🗺 Roadmap

- [ ] Add `payment_status` handler (currently called by gateway but no handler exists)
- [ ] JWT authentication on WebSocket driver gateway (currently `driverId` from query string)
- [ ] Sequential fallback in allocation: if no driver accepts within 30s, expand radius
- [ ] Trip tracking: push driver location to rider via WebSocket during ACCEPTED → COMPLETED
- [ ] Rating system: post-ride rating flow
- [ ] Driver earnings dashboard (daily/weekly)
- [ ] Geofencing: restrict service to specific cities
- [ ] Ride sharing (UberPool-style) — could leverage Min-Cost Flow algorithm

---

## 📄 License

MIT © 2026 manishek14
