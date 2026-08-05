import { Injectable, Inject, ConflictException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Driver } from '../entities/driver.entity';
import { DriverStatus } from '../domain/driver-status.enum';
import { DRIVER_LOCATION_PORT, DriverLocationPort, NearbyDriver } from '../domain/ports/driver-location.port';
import { UpdateLocationInput } from './interfaces/UpdateLocationInput.interface';
import { RegisterDriverInput } from './interfaces/RegisterDriverInput.interface';


@Injectable()
export class RegisterDriverUseCase {
  constructor(
    @InjectRepository(Driver)
    private readonly driverRepo: Repository<Driver>,
  ) {}

  async execute(input: RegisterDriverInput): Promise<Driver> {
    const existing = await this.driverRepo.findOne({
      where: { userId: input.userId },
    });

    if (existing) throw new ConflictException(`راننده با userId=${input.userId} قبلاً ثبت شده است`);

    const driver = this.driverRepo.create({
      userId: input.userId,
      nationalId: input.nationalId,
      vehicleInfo: input.vehicleInfo,
      supportedVehicleTypes: input.supportedVehicleTypes || ['ECONOMY'],
      licenseNumber: input.licenseNumber,
      licenseImageUrl: input.licenseImageUrl,
      licenseBackImageUrl: input.licenseBackImageUrl,
      faceImageUrl: input.faceImageUrl,
      vehicleImageUrl: input.vehicleImageUrl,
      plateImageUrl: input.plateImageUrl,
      referralCode: input.referralCode,
      description: input.description,
      status: DriverStatus.PENDING,
      isOnline: false,
      rating: 5.0,
      totalRides: 0,
    });

    const savedDriver = await this.driverRepo.save(driver);

    return savedDriver;
  }
}

@Injectable()
export class UpdateDriverLocationUseCase {
  constructor(
    @Inject(DRIVER_LOCATION_PORT) private readonly locationPort: DriverLocationPort,
    @InjectRepository(Driver)
    private readonly driverRepo: Repository<Driver>,
  ) {}

  async execute(input: UpdateLocationInput): Promise<void> {
    await this.locationPort.updateLocation(
      String(input.driverId),
      input.userId,
      input.lat,
      input.lng,
    );

    const driver = await this.driverRepo.findOne({
      where: { id: input.driverId },
    });

    if (driver && !driver.isOnline) {
      driver.isOnline = true;
      await this.driverRepo.save(driver);
    }

  }
}

@Injectable()
export class SetDriverOfflineUseCase {
  constructor(
    @Inject(DRIVER_LOCATION_PORT) private readonly locationPort: DriverLocationPort,
    @InjectRepository(Driver)
    private readonly driverRepo: Repository<Driver>,
  ) {}

  async execute(driverId: number): Promise<void> {
    await this.locationPort.removeDriver(String(driverId));

    const driver = await this.driverRepo.findOne({
      where: { id: driverId },
    });

    if (driver && driver.isOnline) {
      driver.isOnline = false;
      await this.driverRepo.save(driver);
    }
  }
}

@Injectable()
export class FindNearbyDriversUseCase {

  constructor(
    @Inject(DRIVER_LOCATION_PORT) private readonly locationPort: DriverLocationPort,
    @InjectRepository(Driver)
    private readonly driverRepo: Repository<Driver>,
  ) {}

  async execute(lat: number, lng: number, radiusKm: number, limit = 10): Promise<NearbyDriver[]> {
    const nearbyFromRedis = await this.locationPort.findNearby(lat, lng, radiusKm, limit);

    if (nearbyFromRedis.length === 0) return [];
    

    const driverIds = nearbyFromRedis.map((d) => parseInt(d.driverId, 10));

    const drivers = await this.driverRepo
      .createQueryBuilder('driver')
      .where('driver.id IN (:...ids)', { ids: driverIds })
      .andWhere('driver.status = :status', { status: DriverStatus.APPROVED })
      .getMany();

    const driverMap = new Map(drivers.map((d) => [d.id, d]));

    const result = nearbyFromRedis
      .filter((d) => driverMap.has(parseInt(d.driverId, 10)))
      .map((d) => ({
        driverId: d.driverId,
        userId: d.userId,
        distanceKm: d.distanceKm,
        lat: d.lat,
        lng: d.lng,
      }));

    return result;
  }
}

@Injectable()
export class GetDriverStatusUseCase {
  constructor(
    @InjectRepository(Driver)
    private readonly driverRepo: Repository<Driver>,
  ) {}

  async execute(driverId: number): Promise<Driver> {
    const driver = await this.driverRepo.findOne({
      where: { id: driverId },
    });

    if (!driver) throw new NotFoundException(`Driver with id ${driverId} not found`);

    return driver;
  }
}