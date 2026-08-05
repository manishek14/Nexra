# 📁 ne365 (Microservices) — Project Structure

```
ne365- (microservices)/
├── start-all.js                          # Launch all microservices
├── PROJECT_STRUCTURE.md
├── .gitignore
│
├── 📦 api-gateway/                       # 🚪 API Gateway Service (NestJS)
│   ├── .env.example
│   ├── .gitignore
│   ├── .prettierrc
│   ├── eslint.config.mjs
│   ├── nest-cli.json
│   ├── package.json
│   ├── tsconfig.build.json
│   ├── tsconfig.json
│   └── 📁 src/
│       ├── 📄 main.ts                    # Entry point
│       ├── 📄 app.module.ts              # Root module (imports all gateway modules)
│       │
│       ├── 📁 common/                    # Cross-cutting concerns
│       │   ├── 📁 filters/
│       │   │   └── 📄 rpc-exception.filter.ts
│       │   ├── 📁 guards/
│       │   └── 📁 interceptor/
│       │
│       ├── 📁 constant/                  # Microservice name constants
│       │   └── 📄 microservices-name.ts
│       │
│       ├── 📁 core/                      # 🔐 Core/Auth gateway layer
│       │   ├── 📄 core.module.ts
│       │   ├── 📄 core.service.ts
│       │   ├── 📁 controllers/
│       │   │   ├── 📄 auth.controller.ts
│       │   │   ├── 📄 sms.controller.ts
│       │   │   ├── 📄 user.controller.ts
│       │   │   └── 📄 wallet.controller.ts
│       │   ├── 📁 decorators/
│       │   ├── 📁 dto/
│       │   │   ├── 📁 auth/
│       │   │   ├── 📁 otp/
│       │   │   ├── 📁 users/
│       │   │   └── 📁 wallet/
│       │   ├── 📁 guards/
│       │   └── 📁 strategies/
│       │       └── 📄 jwt.strategy.ts
│       │
│       ├── 📁 shared/                    # Shared constants & enums
│       │   ├── 📁 constant/
│       │   │   └── 📄 microservices-name.ts
│       │   └── 📁 enums/
│       │
│       ├── 📁 allocation/                # 🚕 Allocation (Ride) Gateway
│       │   ├── 📄 allocation.module.ts
│       │   ├── 📄 allocation.controller.ts
│       │   ├── 📄 allocation.service.ts
│       │   └── 📁 dto/
│       │
│       ├── 📁 driver/                    # 👨‍✈️ Driver Gateway
│       │   ├── 📄 driver.module.ts
│       │   ├── 📄 driver.controller.ts
│       │   ├── 📄 driver.service.ts
│       │   └── 📁 dto/
│       │
│       ├── 📁 estimation/                # 💰 Fare Estimation Gateway
│       │   ├── 📄 estimation.module.ts
│       │   ├── 📄 estimation.controller.ts
│       │   ├── 📄 estimation.service.ts
│       │   └── 📁 dto/
│       │
│       ├── 📁 food/                      # 🍔 Food Gateway
│       │   ├── 📄 food.module.ts
│       │   ├── 📄 food.controller.ts
│       │   └── 📁 dto/
│       │
│       ├── 📁 installment/               # 🏦 Installment Gateway
│       │   ├── 📄 installment.module.ts
│       │   ├── 📄 installment.controller.ts
│       │   └── 📁 dto/
│       │
│       ├── 📁 payment/                   # 💳 Payment Gateway
│       │   ├── 📄 payment.module.ts
│       │   ├── 📄 payment.controller.ts
│       │   ├── 📄 payment.service.ts
│       │   └── 📁 dto/
│       │
│       ├── 📁 realtime/                  # ⚡ Realtime WebSocket Gateway
│       │   ├── 📄 realtime.module.ts
│       │   ├── 📄 driver.gateway.ts      # Socket.IO driver namespace
│       │   └── 📄 gateway-redis.service.ts
│       │
│       └── 📁 taxi/                      # 🚕 Taxi Gateway
│           ├── 📄 taxi.module.ts
│           ├── 📄 taxi.controller.ts
│           ├── 📄 taxi.service.ts
│           ├── 📁 dto/
│           └── 📁 enums/
│
├── 📦 core-services/                     # 🖥️ Core Backend Service (Auth, Users, Wallet, OTP, SMS)
│   ├── .env.example
│   ├── .gitignore
│   ├── .prettierrc
│   ├── eslint.config.mjs
│   ├── nest-cli.json
│   ├── package.json
│   ├── tsconfig.build.json
│   ├── tsconfig.json
│   └── 📁 src/
│       ├── 📄 main.ts                    # Entry point
│       ├── 📄 app.module.ts              # Root module
│       ├── 📁 config/
│       │   └── 📄 typeorm.config.ts      # TypeORM async config
│       └── 📁 modules/
│           ├── 📁 auth/                  # 🔐 Authentication Module
│           │   ├── 📄 auth.module.ts
│           │   ├── 📄 auth.controller.ts
│           │   ├── 📄 auth.service.ts
│           │   ├── 📁 entities/
│           │   │   └── 📄 refreshToken.entity.ts
│           │   ├── 📁 dto/
│           │   │   ├── 📄 login.dto.ts
│           │   │   ├── 📄 register.dto.ts
│           │   │   └── 📄 refreshToken.dto.ts
│           │   └── 📁 enums/
│           │       └── 📄 user.role.enum.ts
│           ├── 📁 otp/                   # 📱 OTP Module
│           │   ├── 📄 otp.module.ts
│           │   ├── 📄 otp.controller.ts
│           │   ├── 📄 otp.service.ts
│           │   ├── 📁 entities/
│           │   │   └── 📄 otp.entity.ts
│           │   ├── 📁 dto/
│           │   └── 📁 interfaces/
│           ├── 📁 users/                 # 👤 Users Module
│           │   ├── 📄 user.module.ts
│           │   ├── 📄 user.controller.ts
│           │   ├── 📄 user.service.ts
│           │   ├── 📁 entities/
│           │   │   └── 📄 user.entity.ts
│           │   └── 📁 dto/
│           ├── 📁 wallet/                # 💰 Wallet Module
│           │   ├── 📄 wallet.module.ts
│           │   ├── 📄 wallet.controller.ts
│           │   ├── 📄 wallet.service.ts
│           │   ├── 📁 entities/
│           │   │   ├── 📄 wallet.entity.ts
│           │   │   ├── 📄 transaction.entity.ts
│           │   │   └── 📁 enums/
│           │   └── 📁 dto/
│           └── 📁 sms/                   # ✉️ SMS Module
│               ├── 📄 sms.module.ts
│               ├── 📄 sms.controller.ts
│               ├── 📄 sms.service.ts
│               ├── 📁 dto/
│               ├── 📁 listners/
│               │   └── 📄 sendSms.listner.ts
│               └── 📁 sms-processor/
│                   └── 📄 sendSms.processor.ts
│
├── 📦 taxi-services/                     # 🚕 Taxi Service (Rides, Drivers, Allocation, Estimation)
│   ├── .env.example
│   ├── .gitignore
│   ├── .prettierrc
│   ├── eslint.config.mjs
│   ├── nest-cli.json
│   ├── package.json
│   ├── tsconfig.build.json
│   ├── tsconfig.json
│   └── 📁 src/
│       ├── 📄 main.ts                    # Entry point
│       ├── 📄 app.module.ts              # Root module
│       ├── 📁 config/
│       │   ├── 📄 typeorm.config.ts
│       │   └── 📁 redis/
│       │       ├── 📄 redis.module.ts
│       │       └── 📄 redis.service.ts
│       └── 📁 modules/
│           ├── 📁 taxi/                  # 🚕 Taxi / Ride Module
│           │   ├── 📄 taxi.module.ts
│           │   ├── 📄 taxi.controller.ts
│           │   ├── 📄 taxi.service.ts
│           │   ├── 📁 dto/
│           │   │   ├── 📄 create-taxi.dto.ts
│           │   │   ├── 📄 location.dto.ts
│           │   │   └── 📄 update-ride.dto.ts
│           │   ├── 📁 entities/
│           │   │   ├── 📄 ride.entity.ts
│           │   │   └── 📄 bigint-transformer.ts
│           │   └── 📁 enums/
│           │       ├── 📄 ride-status.enum.ts
│           │       └── 📄 ride-type.enum.ts
│           ├── 📁 Driver/                # 👨‍✈️ Driver Module
│           │   ├── 📄 driver.module.ts
│           │   ├── 📄 driver.controller.ts
│           │   ├── 📁 application/
│           │   │   ├── 📄 driver.usecases.ts
│           │   │   └── 📁 interfaces/
│           │   ├── 📁 domain/
│           │       └── 📁 ports/
│           │   ├── 📁 entities/
│           │   │   └── 📄 driver.entity.ts
│           │   ├── 📁 dto/
│           │   └── 📁 infrastructure/
│           │       ├── 📄 redis-driver-location.adapter.ts
│           │       └── 📄 redis-driver-notification.adapter.ts
│           ├── 📁 estimation/            # 💰 Fare Estimation Module
│           │   ├── 📄 estimation.module.ts
│           │   ├── 📄 estimation.controller.ts
│           │   ├── 📁 application/
│           │   │   └── 📄 estimate-fare.usecase.ts
│           │   ├── 📁 domain/
│           │   │   ├── 📄 fare-calculator.algorithm.ts
│           │   │   └── 📁 ports/
│           │   │       ├── 📄 demand.port.ts
│           │   │       └── 📄 routing.port.ts
│           │   ├── 📁 dto/
│           │   └── 📁 infrastructure/
│           │       ├── 📄 neshan-routing.adapter.ts
│           │       └── 📄 redis-demand.adapter.ts
│           └── 📁 allocation/            # 🚕 Allocation Module
│               ├── 📄 allocation.module.ts
│               ├── 📄 allocation.controller.ts
│               ├── 📁 application/
│               │   └── 📄 allocation.usecases.ts
│               ├── 📁 domain/
│               │   ├── 📄 allocation.algorithm.ts
│               │   └── 📁 ports/
│               │       └── 📄 allocation.port.ts
│               ├── 📁 dto/
│               └── 📁 infrastructure/
│                   └── 📄 redis-allocation.adapter.ts
│
├── 📦 food-services/                     # 🍔 Food Service (Restaurants, Orders)
│   ├── .env.example
│   ├── .gitignore
│   ├── .prettierrc
│   ├── eslint.config.mjs
│   ├── nest-cli.json
│   ├── package.json
│   ├── tsconfig.build.json
│   ├── tsconfig.json
│   └── 📁 src/
│       ├── 📄 main.ts                    # Entry point
│       ├── 📄 app.module.ts              # Root module
│       ├── 📁 common/
│       │   ├── 📄 order-line-item.type.ts
│       │   └── 📄 order-status.type.ts
│       ├── 📁 entities/
│       │   ├── 📄 food-order.entity.ts
│       │   ├── 📄 menu-item.entity.ts
│       │   └── 📄 restaurant.entity.ts
│       ├── 📁 orders/
│       │   ├── 📄 orders.controller.ts
│       │   ├── 📄 orders.service.ts
│       │   └── 📁 dto/
│       │       ├── 📄 create-order.dto.ts
│       │       └── 📄 update-order-status.dto.ts
│       ├── 📁 restaurants/
│       │   ├── 📄 restaurants.controller.ts
│       │   └── 📄 restaurants.service.ts
│       └── 📁 seed/
│           ├── 📄 seed.module.ts
│           └── 📄 seed.service.ts
│
├── 📦 installment-services/              # 🏦 Installment Service
│   ├── .env.example
│   ├── .gitignore
│   ├── .prettierrc
│   ├── eslint.config.mjs
│   ├── nest-cli.json
│   ├── package.json
│   ├── tsconfig.build.json
│   ├── tsconfig.json
│   └── 📁 src/
│       ├── 📄 main.ts                    # Entry point
│       ├── 📄 app.module.ts              # Root module
│       ├── 📁 common/
│       ├── 📁 config/
│       │   └── 📄 typeorm.config.ts
│       ├── 📁 entities/
│       │   └── 📄 installment-plan.entity.ts
│       └── 📁 installments/
│           ├── 📄 installments.module.ts
│           ├── 📄 installments.controller.ts
│           ├── 📄 installments.service.ts
│           └── 📁 dto/
│               ├── 📄 create-installment.dto.ts
│               └── 📄 pay-installment.dto.ts
│
└── 📦 payment-services/                  # 💳 Payment Service (Mellat / Zibal)
    ├── 📄 .env.example
    ├── 📄 .gitignore
    ├── 📄 .prettierrc
    ├── 📄 eslint.config.mjs
    ├── 📄 nest-cli.json
    ├── 📄 package.json
    ├── 📄 tsconfig.build.json
    ├── 📄 tsconfig.json
    └── 📁 src/
        ├── 📄 main.ts                    # Entry point
        ├── 📄 app.module.ts              # Root module
        ├── 📁 config/
        │   ├── 📄 typeorm.config.ts
        │   └── 📁 redis/
        │       ├── 📄 redis.module.ts
        │       └── 📄 redis.service.ts
        └── 📁 modules/
            ├── 📁 domain/
            │   └── 📄 payment.entity.ts
            ├── 📁 dto/
            │   └── 📄 payment.dto.ts
            ├── 📁 infrastructure/
            │   ├── 📄 mellat-payment.adapter.ts
            │   └── 📄 zibal-payment.adapter.ts
            ├── 📁 payment/
            │   ├── 📄 payment.module.ts
            │   ├── 📄 payment.controller.ts
            │   └── 📄 payment.service.ts
            └── 📁 processors/
                └── 📄 payment.processor.ts
```

---

## 🧠 Architecture Overview

```
┌──────────────────────────────────────────────────────────────────┐
│                        🌐 API GATEWAY                            │
│                (NestJS — TCP Microservice Clients)               │
│                                                                    │
│  ┌──────┐ ┌──────┐ ┌────────┐ ┌──────┐ ┌──────┐ ┌───────┐      │
│  │ Auth │ │ Taxi │ │ Food   │ │ Inst │ │ Pay  │ │ Realtime     │
│  │ Ctrl │ │ Ctrl │ │ Ctrl   │ │ Ctrl │ │ Ctrl │ │ (WS)         │
│  └──┬───┘ └──┬───┘ └───┬────┘ └──┬───┘ └──┬───┘ └──┬─────┘      │
│     │        │         │         │         │         │           │
│     │        │   ┌─────┴─────┐   │         │         │           │
│     │        │   │Taxi(Driver│   │         │         │           │
│     │        │   │ Estimation│   │         │         │           │
│     │        │   │ Alloc)    │   │         │         │           │
│     │        │   └─────┬─────┘   │         │         │           │
└─────┼────────┼─────────┼─────────┼─────────┼─────────┼───────────┘
      │        │         │         │         │         │
      │        │         │         │         │         │     TCP / Microservice
      ▼        ▼         ▼         ▼         ▼         ▼
  Core      Taxi      Food     Installment  Payment   (Redis)
  Services  Services  Services Services    Services   (Pub/Sub)
  (Auth,    (Rides,   (Orders, (Installment (Mellat,   (Realtime
   Users,    Drivers,  Menu,    plans &     Zibal)     driver
   Wallet,   Estimate, Restaur-  payments)              offers)
   OTP,      Alloc)   ants)
   SMS)
```

---

## 🗄️ Database Entity Relationships

### Core Services
```
┌──────────────────┐          ┌──────────────────────┐
│      User        │          │    RefreshToken      │
│──────────────────│          │──────────────────────│
│ id (PK)          │◄─────────┤ user (FK)            │
│ phone (unique)   │    1:N   │ hashedToken          │
│ email            │          │ revokedAt            │
│ password         │          │ createdAt            │
│ fullName         │          └──────────────────────┘
│ avatar           │
│ role (enum)      │          ┌──────────────────────┐
│ isPhoneVerified  │          │       OTP            │
│ isBanned         │          │──────────────────────│
│ createdAt        │          │ phone                │
│ updatedAt        │          │ code                 │
└────────┬─────────┘          │ expiresAt            │
         │                    └──────────────────────┘
         │ 1:1
         ▼
┌──────────────────┐          ┌──────────────────────┐
│     Wallet       │          │    Transaction       │
│──────────────────│          │──────────────────────│
│ id (PK)          │◄─────────┤ wallet (FK)          │
│ user (FK)        │    1:N   │ type (enum)          │
│ balance          │          │ amount               │
│ isActive         │          │ balanceAfter         │
│ version (optim.) │          │ description          │
│ createdAt        │          │ referenceId          │
│ updatedAt        │          │ createdAt            │
└──────────────────┘          └──────────────────────┘
```

### Food Services
```
┌──────────────────┐          ┌──────────────────────┐
│    Restaurant    │          │    MenuItem          │
│──────────────────│          │──────────────────────│
│ id (PK)          │◄─────────┤ restaurant (FK)      │
│ name             │    1:N   │ name                 │
│ address          │          │ price                │
│ phone            │          │ available            │
└────────┬─────────┘          └──────────────────────┘
         │ 1:N
         ▼
┌──────────────────────┐
│     FoodOrder        │
│──────────────────────│
│ id (PK)              │
│ restaurant (FK)      │
│ status (enum)        │
│ lineItems (JSON)     │
│ totalAmount          │
│ createdAt            │
└──────────────────────┘
```

---

## 📡 Communication Flow

```
         ┌──────────┐         TCP         ┌──────────────┐
         │  Client  │ ──────────────────▶ │  Core        │
         │  (React/ │ ◀────────────────── │  Services    │
         │  Mobile) │    HTTP/REST        │  (NestJS)    │
         └────┬─────┘                     └──────┬───────┘
              │                                   │
              ▼                                   ▼
      ┌───────────────┐                  ┌──────────────┐
      │  API Gateway  │                  │ PostgreSQL   │
      │  (NestJS)     │                  │  Database    │
      └───────┬───────┘                  └──────────────┘
              │  TCP Microservice
              ├──▶ Taxi Services
              ├──▶ Food Services
              ├──▶ Installment Services
              ├──▶ Payment Services
              └──▶ Core Services
              │
              └──▶ Redis Pub/Sub (Realtime / Driver offers)
```

---

## 🛠️ Tech Stack

| Layer             | Technology                                     |
|-------------------|------------------------------------------------|
| **Runtime**       | Node.js                                        |
| **Language**      | TypeScript                                     |
| **Framework**     | NestJS                                         |
| **API Style**     | REST (API Gateway) + TCP (Microservices)       |
| **ORM**           | TypeORM                                        |
| **Database**      | PostgreSQL                                     |
| **Cache / PubSub**| Redis                                          |
| **Realtime**      | Socket.IO (WebSocket Gateway)                  |
| **Payments**      | Mellat (behpardakht) + Zibal adapters          |
| **Auth**          | JWT + Refresh Token Rotation                   |
| **Validation**    | class-validator + class-transformer            |
| **Routing/Fare**  | Neshan API (routing adapter)                   |
