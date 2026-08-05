# 📁 ne365 (Microservices) — Project Structure

```
ne365- (microservices)/
│start-all.js
├── 📦 api-gateway/                          # API Gateway Service (NestJS)
│   ├── .gitignore
│   ├── .prettierrc
│   ├── eslint.config.mjs
│   ├── nest-cli.json
│   ├── package.json
│   ├── tsconfig.build.json
│   ├── tsconfig.json
│   ├── README.md
│   │
│   └── 📁 src/
│       ├── 📄 main.ts                       # Entry point
│       ├── 📄 app.module.ts                 # Root module
│       │
│       ├── 📁 common/                       # Cross-cutting concerns
│       │   ├── 📁 filters/
│       │   │   └── 📄 rpc-exception.filter.ts
│       │   └── 📁 guards/
│       │
│       ├── 📁 core/                         # Core business logic layer
│       │   ├── 📄 core.module.ts
│       │   ├── 📄 core.service.ts
│       │   │
│       │   ├── 📁 controllers/
│       │   │   ├── 📄 auth.controller.ts
│       │   │   ├── 📄 user.controller.ts
│       │   │   └── 📄 wallet.controller.ts
│       │   │
│       │   ├── 📁 decorators/
│       │   ├── 📁 dto/
│       │   │   ├── 📁 users/
│       │   │   │   └── 📄 create-user.dto.ts
│       │   │   └── 📁 wallet/
│       │   │       └── 📄 wallet-transaction.dto.ts
│       │   │
│       │   ├── 📁 guards/
│       │   └── 📁 strategies/
│       │       └── 📄 jwt.strategy.ts
│       │
│       └── 📁 shared/                       # Shared utilities & constants
│           ├── 📁 constant/
│           │   └── 📄 microservices-name.ts
│           └── 📁 enums/
│               └── 📄 transaction-type.enum.ts
│
│
├── 📦 core-services/                        # Core Backend Service (NestJS + TypeORM + PostgreSQL)
│   ├── .gitignore
│   ├── .prettierrc
│   ├── eslint.config.mjs
│   ├── nest-cli.json
│   ├── package.json
│   ├── tsconfig.build.json
│   ├── tsconfig.json
│   ├── README.md
│   │
│   └── 📁 src/
│       ├── 📄 main.ts                       # Entry point
│       ├── 📄 app.module.ts                 # Root module
│       │
│       ├── 📁 config/                       # App configurations
│       │   └── 📄 typeorm.config.ts         # TypeORM async config
│       │
│       └── 📁 modules/                      # Feature modules
│           │
│           ├── 📁 auth/                     # 🔐 Authentication Module
│           │   ├── 📄 auth.module.ts
│           │   ├── 📄 auth.controller.ts
│           │   ├── 📄 auth.service.ts
│           │   │
│           │   ├── 📁 entities/
│           │   │   └── 📄 refreshToken.entity.ts
│           │   │
│           │   ├── 📁 dto/
│           │   │   ├── 📄 login.dto.ts
│           │   │   ├── 📄 register.dto.ts
│           │   │   └── 📄 refreshToken.dto.ts
│           │   │
│           │   └── 📁 enums/
│           │       └── 📄 user.role.enum.ts
│           │
│           ├── 📁 otp/                      # 📱 OTP Verification Module
│           │   ├── 📄 otp.module.ts
│           │   ├── 📄 otp.controller.ts
│           │   ├── 📄 otp.service.ts
│           │   │
│           │   ├── 📁 entities/
│           │   │   └── 📄 otp.entity.ts
│           │   │
│           │   ├── 📁 dto/
│           │   │   ├── 📄 otp-send.dto.ts
│           │   │   └── 📄 otp-verify.dto.ts
│           │   │
│           │   └── 📁 interfaces/
│           │       └── 📄 sms-provider.interface.ts
│           │
│           ├── 📁 users/                    # 👤 Users Module
│           │   ├── 📄 user.module.ts
│           │   ├── 📄 user.controller.ts
│           │   ├── 📄 user.service.ts
│           │   │
│           │   ├── 📁 entities/
│           │   │   └── 📄 user.entity.ts
│           │   │
│           │   └── 📁 dto/
│           │       ├── 📄 create-user.dto.ts
│           │       └── 📄 create-user-with-wallet.dto.ts
│           │
│           └── 📁 wallet/                   # 💰 Wallet Module
│               ├── 📄 wallet.module.ts
│               ├── 📄 wallet.controller.ts
│               ├── 📄 wallet.service.ts
│               │
│               ├── 📁 entities/
│               │   ├── 📄 wallet.entity.ts
│               │   └── 📄 transaction.entity.ts
│               │
│               └── 📁 dto/
│                   ├── 📄 create-wallet.dto.ts
│                   ├── 📄 wallet-transaction.dto.ts
│                   └── 📄 get-wallet.dto.ts
├── 📦 taxi-services/                        
```

---

## 🧠 Architecture Overview

```
┌──────────────────────────────────────────────────────────┐
│                     🌐 API GATEWAY                       │
│           (NestJS — TCP Microservice Client)             │
│                                                          │
│   ┌────────────┐  ┌────────────┐  ┌───────────────┐    │
│   │ Auth Ctrl  │  │ User Ctrl  │  │ Wallet Ctrl   │    │
│   └──────┬─────┘  └──────┬─────┘  └───────┬───────┘    │
│          │               │                │             │
│          └───────────────┼────────────────┘             │
│                          │                              │
│                 ┌────────┴─────────┐                   │
│                 │   Core Service   │                   │
│                 │   (TCP Proxy)    │                   │
│                 └────────┬─────────┘                   │
└──────────────────────────┼─────────────────────────────┘
                           │  TCP / Microservice
                           ▼
┌──────────────────────────────────────────────────────────┐
│                    🖥️ CORE SERVICES                      │
│           (NestJS — TypeORM — PostgreSQL)                │
│                                                          │
│   ┌──────────┐  ┌──────────┐  ┌───────┐  ┌──────────┐ │
│   │  Auth    │  │   OTP    │  │ Users │  │  Wallet  │ │
│   │  Module  │  │  Module  │  │ Module│  │  Module  │ │
│   └────┬─────┘  └────┬─────┘  └───┬───┘  └────┬─────┘ │
│        │              │            │            │       │
│        └──────────────┴────────────┴────────────┘       │
│                           │                              │
│                  ┌────────┴─────────┐                   │
│                  │    PostgreSQL    │                   │
│                  │     Database     │                   │
│                  └──────────────────┘                   │
└──────────────────────────────────────────────────────────┘
```

---

## 🗄️ Database Entity Relationships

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

---

## 📡 Communication Flow

```
         ┌──────────┐         TCP         ┌────────────┐
         │  Client  │ ──────────────────▶ │  Core      │
         │  (React/ │ ◀────────────────── │  Services  │
         │  Mobile) │    HTTP/REST        │  (NestJS)  │
         └────┬─────┘                     └──────┬─────┘
              │                                   │
              ▼                                   ▼
      ┌───────────────┐                  ┌──────────────┐
      │  API Gateway  │                  │ PostgreSQL   │
      │  (NestJS)     │                  │  Database    │
      └───────────────┘                  └──────────────┘
```

---

## 🛠️ Tech Stack

| Layer          | Technology                               |
|----------------|------------------------------------------|
| **Runtime**    | Node.js                                  |
| **Language**   | TypeScript                               |
| **Framework**  | NestJS                                   |
| **API Style**  | REST (API Gateway) + TCP (Microservices) |
| **ORM**        | TypeORM                                  |
| **Database**   | PostgreSQL                               |
| **Auth**       | JWT + Refresh Token Rotation             |
| **Validation** | class-validator + class-transformer      |
