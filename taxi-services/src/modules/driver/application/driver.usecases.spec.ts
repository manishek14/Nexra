import {
  RegisterDriverUseCase,
  UpdateDriverLocationUseCase,
  SetDriverOfflineUseCase,
  FindNearbyDriversUseCase,
  GetDriverStatusUseCase,
} from './driver.usecases';
import { DriverLocationPort, DRIVER_LOCATION_PORT, NearbyDriver } from '../domain/ports/driver-location.port';
import { DriverStatus } from '../domain/driver-status.enum';
import { Driver } from '../entities/driver.entity';
import { Repository } from 'typeorm';
import { ConflictException, NotFoundException } from '@nestjs/common';

// Helper: create a mock Driver object
function createMockDriver(overrides: Partial<Driver> = {}): Driver {
  return {
    id: 1,
    userId: 100,
    nationalId: '0012345678',
    vehicleInfo: { plate: '12-IR-345', model: 'Pride', color: 'White', year: 2020 },
    supportedVehicleTypes: ['ECONOMY'],
    status: DriverStatus.PENDING,
    isOnline: false,
    rating: 5.0,
    totalRides: 0,
    licenseNumber: 'DRV-12345',
    licenseImageUrl: null,
    licenseBackImageUrl: null,
    faceImageUrl: null,
    vehicleImageUrl: null,
    plateImageUrl: null,
    referralCode: null,
    description: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  } as Driver;
}

// Helper: create a mock TypeORM Repository
function createMockRepo<T>(): jest.Mocked<Repository<T>> {
  return {
    findOne: jest.fn(),
    find: jest.fn(),
    create: jest.fn((entity: any) => entity as T),
    save: jest.fn(async (entity: any) => entity as T),
    createQueryBuilder: jest.fn(() => ({
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      getMany: jest.fn(),
    }) as any),
  } as unknown as jest.Mocked<Repository<T>>;
}

describe('RegisterDriverUseCase', () => {
  let useCase: RegisterDriverUseCase;
  let driverRepo: jest.Mocked<Repository<Driver>>;

  beforeEach(() => {
    driverRepo = createMockRepo<Driver>();
    useCase = new RegisterDriverUseCase(driverRepo);
  });

  it('creates a new driver with PENDING status and default rating', async () => {
    driverRepo.findOne.mockResolvedValue(null);

    await useCase.execute({
      userId: 100,
      nationalId: '0012345678',
      vehicleInfo: { plate: '12-IR-345', model: 'Pride', color: 'White' },
    });

    expect(driverRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 100,
        nationalId: '0012345678',
        status: DriverStatus.PENDING,
        isOnline: false,
        rating: 5.0,
        totalRides: 0,
      }),
    );
    expect(driverRepo.save).toHaveBeenCalled();
  });

  it('defaults supportedVehicleTypes to ["ECONOMY"] when not provided', async () => {
    driverRepo.findOne.mockResolvedValue(null);

    await useCase.execute({ userId: 100 });

    const created = driverRepo.create.mock.calls[0][0] as Driver;
    expect(created.supportedVehicleTypes).toEqual(['ECONOMY']);
  });

  it('throws ConflictException if driver with same userId already exists', async () => {
    driverRepo.findOne.mockResolvedValue(createMockDriver());

    await expect(useCase.execute({ userId: 100 })).rejects.toThrow(ConflictException);
    expect(driverRepo.create).not.toHaveBeenCalled();
    expect(driverRepo.save).not.toHaveBeenCalled();
  });
});

describe('UpdateDriverLocationUseCase', () => {
  let useCase: UpdateDriverLocationUseCase;
  let locationPort: jest.Mocked<DriverLocationPort>;
  let driverRepo: jest.Mocked<Repository<Driver>>;

  beforeEach(() => {
    locationPort = {
      updateLocation: jest.fn(),
      removeDriver: jest.fn(),
      findNearby: jest.fn(),
      getLocation: jest.fn(),
    };
    driverRepo = createMockRepo<Driver>();
    useCase = new UpdateDriverLocationUseCase(locationPort, driverRepo);
  });

  it('updates location in Redis and marks driver as online in DB', async () => {
    const offlineDriver = createMockDriver({ isOnline: false });
    driverRepo.findOne.mockResolvedValue(offlineDriver);

    await useCase.execute({ driverId: 1, userId: 100, lat: 35.7, lng: 51.4 });

    expect(locationPort.updateLocation).toHaveBeenCalledWith('1', 100, 35.7, 51.4);
    expect(driverRepo.save).toHaveBeenCalledWith(expect.objectContaining({ isOnline: true }));
  });

  it('does not save DB if driver is already online', async () => {
    const onlineDriver = createMockDriver({ isOnline: true });
    driverRepo.findOne.mockResolvedValue(onlineDriver);

    await useCase.execute({ driverId: 1, userId: 100, lat: 35.7, lng: 51.4 });

    expect(locationPort.updateLocation).toHaveBeenCalled();
    expect(driverRepo.save).not.toHaveBeenCalled();
  });

  it('does not throw if driver record not found in DB (still updates Redis)', async () => {
    driverRepo.findOne.mockResolvedValue(null);

    await expect(
      useCase.execute({ driverId: 999, userId: 100, lat: 35.7, lng: 51.4 }),
    ).resolves.toBeUndefined();
    expect(locationPort.updateLocation).toHaveBeenCalled();
  });

  it('converts driverId to string when calling location port', async () => {
    driverRepo.findOne.mockResolvedValue(createMockDriver());

    await useCase.execute({ driverId: 42, userId: 100, lat: 0, lng: 0 });

    expect(locationPort.updateLocation).toHaveBeenCalledWith('42', 100, 0, 0);
  });
});

describe('SetDriverOfflineUseCase', () => {
  let useCase: SetDriverOfflineUseCase;
  let locationPort: jest.Mocked<DriverLocationPort>;
  let driverRepo: jest.Mocked<Repository<Driver>>;

  beforeEach(() => {
    locationPort = {
      updateLocation: jest.fn(),
      removeDriver: jest.fn(),
      findNearby: jest.fn(),
      getLocation: jest.fn(),
    };
    driverRepo = createMockRepo<Driver>();
    useCase = new SetDriverOfflineUseCase(locationPort, driverRepo);
  });

  it('removes driver from Redis and marks as offline in DB', async () => {
    const onlineDriver = createMockDriver({ isOnline: true });
    driverRepo.findOne.mockResolvedValue(onlineDriver);

    await useCase.execute(1);

    expect(locationPort.removeDriver).toHaveBeenCalledWith('1');
    expect(driverRepo.save).toHaveBeenCalledWith(expect.objectContaining({ isOnline: false }));
  });

  it('does not save DB if driver is already offline', async () => {
    const offlineDriver = createMockDriver({ isOnline: false });
    driverRepo.findOne.mockResolvedValue(offlineDriver);

    await useCase.execute(1);

    expect(locationPort.removeDriver).toHaveBeenCalled();
    expect(driverRepo.save).not.toHaveBeenCalled();
  });
});

describe('FindNearbyDriversUseCase', () => {
  let useCase: FindNearbyDriversUseCase;
  let locationPort: jest.Mocked<DriverLocationPort>;
  let driverRepo: jest.Mocked<Repository<Driver>>;

  beforeEach(() => {
    locationPort = {
      updateLocation: jest.fn(),
      removeDriver: jest.fn(),
      findNearby: jest.fn(),
      getLocation: jest.fn(),
    };
    driverRepo = createMockRepo<Driver>();
    useCase = new FindNearbyDriversUseCase(locationPort, driverRepo);
  });

  it('returns empty array when no drivers are nearby in Redis', async () => {
    locationPort.findNearby.mockResolvedValue([]);

    const result = await useCase.execute(35.7, 51.4, 3, 10);

    expect(result).toEqual([]);
    expect(driverRepo.createQueryBuilder).not.toHaveBeenCalled();
  });

  it('returns empty array when no nearby drivers are APPROVED', async () => {
    const nearby: NearbyDriver[] = [
      { driverId: '1', userId: 11, distanceKm: 1.0, lat: 35.7, lng: 51.4 },
    ];
    locationPort.findNearby.mockResolvedValue(nearby);
    (driverRepo.createQueryBuilder as any).mockReturnValue({
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      getMany: jest.fn().mockResolvedValue([]), // no approved drivers
    });

    const result = await useCase.execute(35.7, 51.4, 3, 10);

    expect(result).toEqual([]);
  });

  it('returns only APPROVED drivers from Redis Geo + Postgres join', async () => {
    const nearby: NearbyDriver[] = [
      { driverId: '1', userId: 11, distanceKm: 1.0, lat: 35.71, lng: 51.41 },
      { driverId: '2', userId: 12, distanceKm: 2.0, lat: 35.69, lng: 51.42 },
    ];
    locationPort.findNearby.mockResolvedValue(nearby);
    const approvedDriver = createMockDriver({ id: 1, status: DriverStatus.APPROVED });
    (driverRepo.createQueryBuilder as any).mockReturnValue({
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      getMany: jest.fn().mockResolvedValue([approvedDriver]), // only driver 1 is approved
    });

    const result = await useCase.execute(35.7, 51.4, 3, 10);

    expect(result).toHaveLength(1);
    expect(result[0].driverId).toBe('1');
    expect(result[0].userId).toBe(11);
  });

  it('defaults limit to 10 when not specified', async () => {
    locationPort.findNearby.mockResolvedValue([]);

    await useCase.execute(35.7, 51.4, 3);

    expect(locationPort.findNearby).toHaveBeenCalledWith(35.7, 51.4, 3, 10);
  });
});

describe('GetDriverStatusUseCase', () => {
  let useCase: GetDriverStatusUseCase;
  let driverRepo: jest.Mocked<Repository<Driver>>;

  beforeEach(() => {
    driverRepo = createMockRepo<Driver>();
    useCase = new GetDriverStatusUseCase(driverRepo);
  });

  it('returns driver when found', async () => {
    const driver = createMockDriver({ id: 1 });
    driverRepo.findOne.mockResolvedValue(driver);

    const result = await useCase.execute(1);

    expect(result).toBe(driver);
  });

  it('throws NotFoundException when driver does not exist', async () => {
    driverRepo.findOne.mockResolvedValue(null);

    await expect(useCase.execute(999)).rejects.toThrow(NotFoundException);
  });
});
