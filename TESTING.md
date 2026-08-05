# Testing Strategy — ne365 Multi-Service Platform

> How we test ne365: unit tests for pure domain logic, integration tests for use cases with mocked ports, end-to-end tests for HTTP and TCP flows, and the coverage targets we aim for.

---

## 📑 Table of Contents

- [1. Testing Pyramid](#1-testing-pyramid)
- [2. Test Categories](#2-test-categories)
- [3. Test Files Inventory](#3-test-files-inventory)
- [4. Running Tests](#4-running-tests)
- [5. Unit Testing Conventions](#5-unit-testing-conventions)
- [6. E2E Testing Conventions](#6-e2e-testing-conventions)
- [7. Mocking Strategy](#7-mocking-strategy)
- [8. Coverage Targets](#8-coverage-targets)
- [9. CI Integration](#9-ci-integration)
- [10. Known Gaps & Roadmap](#10-known-gaps--roadmap)

---

## 1. Testing Pyramid

We follow the classic testing pyramid:

```
                    ┌─────────┐
                    │   E2E   │  ← Few, slow, full-stack
                    │  ~10%   │
                  ┌─┴─────────┴─┐
                  │ Integration │  ← Moderate, mocked deps
                  │    ~30%     │
                ┌─┴─────────────┴─┐
                │     Unit        │  ← Many, fast, isolated
                │     ~60%        │
                └─────────────────┘
```

- **Unit tests** (~60%): Pure functions, domain algorithms, use cases with mocked ports. Run in <2 seconds per file.
- **Integration tests** (~30%): Controllers with mocked service layer; verifies pattern routing and response shape.
- **E2E tests** (~10%): HTTP endpoints via supertest with mocked TCP clients; verifies validation, auth bypass, and response contracts.

---

## 2. Test Categories

### 2.1 Domain Algorithm Tests (Unit)

**What:** Pure functions with no I/O or NestJS dependencies.

**Examples:**
- `fare-calculator.algorithm.spec.ts` — Tests `calculateFare()` and `computeSurgeMultiplier()` with edge cases (zero distance, max surge, discount clamping).
- `allocation.algorithm.spec.ts` — Tests `decideWinner()` with timestamp ties, single attempts, idempotency.

**Why:** These are the highest-value tests. They're fast (<100ms for 50+ cases), deterministic, and catch bugs in the core business logic.

### 2.2 Use Case Tests (Unit with Mocks)

**What:** Use case classes (`EstimateFareUseCase`, `AcceptRideUseCase`, etc.) with mocked ports.

**Examples:**
- `estimate-fare.usecase.spec.ts` — Mocks `RoutingPort` and `DemandPort`; verifies orchestration logic, error handling, fallback behavior.
- `allocation.usecases.spec.ts` — Mocks `DriverLocationPort`, `DriverNotificationPort`, `AllocationPort`, and `Repository<Ride>`; verifies winner/loser flow, ride state transitions.
- `driver.usecases.spec.ts` — Mocks `DriverLocationPort` and `Repository<Driver>`; verifies registration, location update, offline, find-nearby filtering.

### 2.3 Service Tests (Unit with Mocks)

**What:** Service classes (`TaxiService`, `OrdersService`, `InstallmentsService`, `PaymentService`) with mocked repositories and TCP clients.

**Examples:**
- `taxi.service.spec.ts` — Mocks `Repository<Ride>`, `ClientProxy` (core + payment); verifies fare calculation, ride lifecycle, resilience to payment failures.
- `orders.service.spec.ts` — Mocks `Repository<FoodOrder>`, `MenuItem`, `Restaurant`; verifies order total calculation, menu item validation.
- `installments.service.spec.ts` — Mocks `Repository<InstallmentPlan>`, `InstallmentPayment`; verifies plan approval, payment schedule generation, rounding residual handling.
- `payment.service.spec.ts` — Mocks `Repository<Payment>`, `ZibalPaymentAdapter`, `MellatPaymentAdapter`; verifies create/verify/refund flows, idempotency, provider dispatch.

### 2.4 Controller Tests (Integration, TCP)

**What:** Microservice controllers with mocked services; verifies `@MessagePattern` routing.

**Examples:**
- `taxi.controller.spec.ts` — Spawns a NestJS TCP microservice in-process; sends messages via `ClientProxy`; verifies pattern → handler mapping.
- `wallet.controller.spec.ts` — Same pattern for wallet operations.
- `auth.controller.spec.ts` — Same for auth flows.
- `orders.controller.spec.ts` — Same for food service.
- `installments.controller.spec.ts` — Same for installment service.
- `payment.controller.spec.ts` — Same for payment service.

### 2.5 HTTP E2E Tests (Gateway)

**What:** api-gateway HTTP endpoints via supertest with mocked TCP clients.

**Examples:**
- `rides.e2e-spec.ts` — POST /rides, GET /rides/:id, PATCH /rides/:id/complete, etc.
- `estimation.e2e-spec.ts` — POST /estimation/fare with validation edge cases (missing pickup, out-of-range lat).
- `driver.e2e-spec.ts` — PATCH /drivers/:id/location, GET /drivers/nearby.
- `allocation.e2e-spec.ts` — POST /allocation/rides/:id/broadcast, PATCH /allocation/rides/:id/accept.

---

## 3. Test Files Inventory

### taxi-services
| File | Type | Test Count | What's Tested |
|---|---|---|---|
| `src/modules/estimation/domain/fare-calculator.algorithm.spec.ts` | Unit | ~30 | `calculateFare`, `computeSurgeMultiplier` |
| `src/modules/estimation/application/estimate-fare.usecase.spec.ts` | Unit | ~20 | `EstimateFareUseCase` orchestration |
| `src/modules/allocation/domain/allocation.algorithm.spec.ts` | Unit | ~12 | `decideWinner` |
| `src/modules/allocation/application/allocation.usecases.spec.ts` | Unit | ~12 | `BroadcastRideOfferUseCase`, `AcceptRideUseCase` |
| `src/modules/driver/application/driver.usecases.spec.ts` | Unit | ~18 | 5 driver use cases |
| `src/modules/taxi/taxi.service.spec.ts` | Unit | ~18 | `TaxiService` methods + fare calc |
| `src/modules/taxi/taxi.controller.spec.ts` | Integration | 6 | TCP pattern routing |

### core-services
| File | Type | Test Count | What's Tested |
|---|---|---|---|
| `src/modules/wallet/wallet.controller.spec.ts` | Integration | 8 | TCP patterns for wallet ops |
| `src/modules/auth/auth.controller.spec.ts` | Integration | 7 | TCP patterns for auth ops |

### food-services
| File | Type | Test Count | What's Tested |
|---|---|---|---|
| `src/orders/orders.service.spec.ts` | Unit | ~15 | `OrdersService` calculation + CRUD |
| `src/orders/orders.controller.spec.ts` | Integration | 10 | TCP patterns for food ops |

### installment-services
| File | Type | Test Count | What's Tested |
|---|---|---|---|
| `src/installments/installments.service.spec.ts` | Unit | ~15 | Plan lifecycle, rounding residual |
| `src/installments/installments.controller.spec.ts` | Integration | 7 | TCP patterns for installment ops |

### payment-services
| File | Type | Test Count | What's Tested |
|---|---|---|---|
| `src/modules/payment/payment.service.spec.ts` | Unit | ~15 | Create/verify/refund, idempotency |
| `src/modules/payment/payment.controller.spec.ts` | Integration | 4 | TCP patterns for payment ops |

### api-gateway
| File | Type | Test Count | What's Tested |
|---|---|---|---|
| `test/e2e/rides.e2e-spec.ts` | E2E | 5 | POST/GET/PATCH /rides/* |
| `test/e2e/estimation.e2e-spec.ts` | E2E | 8 | POST /estimation/fare + validation |
| `test/e2e/driver.e2e-spec.ts` | E2E | 7 | Driver location/offline/nearby |
| `test/e2e/allocation.e2e-spec.ts` | E2E | 7 | Broadcast + Accept flows |

**Total: ~250 test cases across 18 spec files.**

---

## 4. Running Tests

### Per-service

```bash
# Run all tests in a service
cd taxi-services && pnpm test

# With coverage report
pnpm test:cov

# Watch mode (during development)
pnpm test -- --watch

# Run a specific test file
pnpm test -- fare-calculator.algorithm.spec.ts

# Run tests matching a pattern
pnpm test -- -t "calculateFare"
```

### All services

```bash
# From project root
for svc in api-gateway core-services taxi-services food-services payment-services installment-services; do
  echo "=== Testing $svc ==="
  cd "$svc" && pnpm test && cd ..
done
```

### E2E tests only (api-gateway)

```bash
cd api-gateway
pnpm test:e2e
```

---

## 5. Unit Testing Conventions

### 5.1 File Naming

- Unit tests: `*.spec.ts` next to the source file.
- E2E tests: `*.e2e-spec.ts` in `test/e2e/` directory.

### 5.2 Test Structure

```typescript
describe('ClassName', () => {
  let service: ClassName;
  let dep1: jest.Mocked<Dep1Type>;

  beforeEach(() => {
    dep1 = { method: jest.fn() };
    service = new ClassName(dep1);
  });

  describe('methodName', () => {
    it('does X when Y', async () => {
      dep1.method.mockResolvedValue(expectedValue);
      const result = await service.methodName(input);
      expect(result).toEqual(expected);
      expect(dep1.method).toHaveBeenCalledWith(input);
    });
  });
});
```

### 5.3 Naming Conventions

- `describe('ClassName')` — Top-level describe is the class/function under test.
- `describe('methodName')` — Group tests by method.
- `it('does X when Y')` — Descriptive, behavior-focused.
- Use `beforeEach` for setup; avoid `beforeAll` unless expensive.

### 5.4 Assertion Style

- Prefer `expect(x).toBe(y)` for primitives.
- Use `expect(x).toEqual({...})` for objects.
- Use `expect(arr).toHaveLength(n)` for arrays.
- For errors: `await expect(fn()).rejects.toThrow(ErrorClass)`.

---

## 6. E2E Testing Conventions

### 6.1 HTTP E2E (api-gateway)

```typescript
describe('Endpoint (e2e)', () => {
  let app: INestApplication;
  let taxiClient: ClientProxy;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true }),
        ClientsModule.registerAsync([{
          name: 'TAXI_SERVICE',
          useFactory: () => ({ transport: Transport.TCP, options: { host: '127.0.0.1', port: 14001 } }),
        }]),
      ],
      providers: [Service],
      controllers: [Controller],
    }).compile();

    app = module.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
    taxiClient = module.get('TAXI_SERVICE');
  });

  afterAll(async () => { await app.close(); });

  it('returns 200 on valid request', async () => {
    jest.spyOn(taxiClient, 'send').mockReturnValue(of(mockResponse) as any);
    const response = await request(app.getHttpServer())
      .post('/endpoint')
      .send(payload)
      .expect(201);
    expect(response.body).toMatchObject({...});
  });
});
```

### 6.2 TCP E2E (microservices)

```typescript
describe('Controller (TCP)', () => {
  let app: INestMicroservice;
  let client: ClientProxy;
  let service: jest.Mocked<Service>;

  beforeAll(async () => {
    service = { method: jest.fn().mockResolvedValue(result) };
    const module = await Test.createTestingModule({
      imports: [ClientsModule.register([{ name: 'TEST', transport: Transport.TCP }])],
      providers: [{ provide: Service, useValue: service }, ...],
      controllers: [Controller],
    }).compile();

    app = module.createNestMicroservice({ transport: Transport.TCP });
    await app.listen();
    client = app.get('TEST');
    await app.connectTransportListener(client as any);
  });

  afterAll(async () => { await app.close(); });

  it('handles pattern', async () => {
    const result = await lastValueFrom(client.send('pattern', payload));
    expect(service.method).toHaveBeenCalledWith(payload);
    expect(result).toEqual(expected);
  });
});
```

---

## 7. Mocking Strategy

### 7.1 Mock Creation

For interfaces (Ports), create typed mocks:

```typescript
const routingMock: jest.Mocked<RoutingPort> = {
  getRoute: jest.fn(),
};
```

For TypeORM repositories, use a helper:

```typescript
function createMockRepo<T>(): jest.Mocked<Repository<T>> {
  return {
    findOne: jest.fn(),
    find: jest.fn(),
    create: jest.fn((e: any) => e as T),
    save: jest.fn(async (e: any) => e as T),
    createQueryBuilder: jest.fn(() => ({
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      getMany: jest.fn(),
    }) as any),
  } as unknown as jest.Mocked<Repository<T>>;
}
```

### 7.2 RxJS Mocking

`ClientProxy.send()` returns an Observable. Mock with `of()` for success, `throwError()` for errors:

```typescript
// Success
client.send.mockReturnValue(of(response) as any);

// Error
client.send.mockReturnValue(throwError(() => new Error('fail')) as any);
```

### 7.3 What NOT to Mock

- **Pure functions** — Test directly; no mock needed.
- **Domain algorithms** — Test with real inputs/outputs.
- **DTOs** — Test via ValidationPipe in e2e tests.

---

## 8. Coverage Targets

### Current targets (per service):

| Service | Statements | Branches | Functions | Lines |
|---|---|---|---|---|
| taxi-services | 70% | 60% | 75% | 70% |
| core-services | 50% | 40% | 55% | 50% |
| food-services | 70% | 60% | 75% | 70% |
| payment-services | 65% | 55% | 70% | 65% |
| installment-services | 75% | 65% | 80% | 75% |
| api-gateway | 40% | 30% | 50% | 40% |

### Why these targets?

- **taxi-services (70%)** — Has the most tested code (Hexagonal modules with pure algorithms).
- **core-services (50%)** — Legacy code with lower coverage; auth/wallet are partially covered.
- **api-gateway (40%)** — Mostly thin controllers that forward to TCP; e2e tests cover the critical paths.
- **installment-services (75%)** — Smaller codebase, fully covered by service + controller tests.

### Running coverage

```bash
cd taxi-services && pnpm test:cov
```

Output:
```
---------------------------|---------|----------|---------|---------|-------------------
File                       | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s
---------------------------|---------|----------|---------|---------|-------------------
All files                  |   71.23 |    61.45 |   75.61 |   70.88 |
 fare-calculator.algorithm |     100 |      100 |     100 |     100 |
 estimate-fare.usecase     |   89.47 |    78.57 |     100 |   88.89 | 42,67
 ...
---------------------------|---------|----------|---------|---------|-------------------
```

---

## 9. CI Integration

### GitHub Actions workflow (recommended)

```yaml
# .github/workflows/test.yml
name: Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    strategy:
      matrix:
        service: [api-gateway, core-services, taxi-services, food-services, payment-services, installment-services]
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
      - run: cd ${{ matrix.service }} && npm install --legacy-peer-deps
      - run: cd ${{ matrix.service }} && npm test -- --coverage
      - uses: codecov/codecov-action@v4
        with:
          directory: ./${{ matrix.service }}/coverage
```

### Pre-commit hook (optional)

```bash
# .husky/pre-commit
#!/bin/sh
for svc in api-gateway core-services taxi-services; do
  cd "$svc" && npm test -- --passWithNoTests || exit 1
  cd ..
done
```

---

## 10. Known Gaps & Roadmap

### Current Gaps

1. **No integration tests for repository layer** — We mock `Repository<T>` everywhere. Should add tests with a real PostgreSQL test container (testcontainers).
2. **No Redis integration tests** — `RedisDriverLocationAdapter`, `RedisAllocationAdapter`, `RedisDemandAdapter` are mocked in use case tests. Should add tests with a real Redis instance.
3. **No WebSocket e2e tests** — `DriverGateway` isn't tested with a real Socket.IO client.
4. **No payment gateway sandbox tests** — Zibal/Mellat adapters are mocked. Should add sandbox tests (gated behind `PAYMENT_TEST_MODE=true`).
5. **api-gateway coverage is low** — Auth, Users, Wallet controllers lack e2e tests.
6. **No load/performance tests** — Should add k6 or Artillery scripts for critical endpoints.

### Roadmap

- [ ] Add testcontainers for PostgreSQL integration tests
- [ ] Add Redis test container for adapter tests
- [ ] Add Socket.IO client tests for DriverGateway
- [ ] Add Zibal/Mellat sandbox tests (gated)
- [ ] Add e2e tests for auth/users/wallet endpoints
- [ ] Add contract tests for TCP patterns (ensure gateway patterns match service patterns)
- [ ] Add mutation testing (stryker) for domain algorithms
- [ ] Set up Codecov coverage reporting
- [ ] Add performance regression tests (k6)

---

## Appendix: Quick Reference

### Common Jest commands

```bash
# Run all tests
pnpm test

# Run with coverage
pnpm test:cov

# Run only e2e
pnpm test:e2e

# Watch mode
pnpm test -- --watch

# Run specific file
pnpm test -- path/to/file.spec.ts

# Run tests matching name pattern
pnpm test -- -t "test name pattern"

# Verbose output
pnpm test -- --verbose

# Stop on first failure
pnpm test -- --bail

# Update snapshots
pnpm test -- -u
```

### Debugging tests

```bash
# Run in band (sequential, for debugging)
pnpm test -- --runInBand

# Debug with Chrome DevTools
pnpm test:debug
# Then open chrome://inspect
```

---

For architecture details, see [DESIGN.md](./DESIGN.md).  
For engineering decisions, see [ENGINEERING_DECISIONS.md](./ENGINEERING_DECISIONS.md).
