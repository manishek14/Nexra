import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DriverController } from './driver.controller';
import {
  RegisterDriverUseCase,
  UpdateDriverLocationUseCase,
  SetDriverOfflineUseCase,
  FindNearbyDriversUseCase,
} from './application/driver.usecases';
import { Driver } from './entities/driver.entity';
import { DRIVER_LOCATION_PORT } from './domain/ports/driver-location.port';
import { DRIVER_NOTIFICATION_PORT } from './domain/ports/driver-notification.port';
import { RedisDriverLocationAdapter } from './infrastructure/redis-driver-location.adapter';
import { RedisDriverNotificationAdapter } from './infrastructure/redis-driver-notification.adapter';
import { RedisModule } from '../../config/redis/redis.module';

@Module({
  imports: [TypeOrmModule.forFeature([Driver]), RedisModule],
  controllers: [DriverController],
  providers: [
    RegisterDriverUseCase,
    UpdateDriverLocationUseCase,
    SetDriverOfflineUseCase,
    FindNearbyDriversUseCase,
    { provide: DRIVER_LOCATION_PORT, useClass: RedisDriverLocationAdapter },
    { provide: DRIVER_NOTIFICATION_PORT, useClass: RedisDriverNotificationAdapter },
  ],
  exports: [
    RegisterDriverUseCase,
    UpdateDriverLocationUseCase,
    SetDriverOfflineUseCase,
    FindNearbyDriversUseCase,
    DRIVER_LOCATION_PORT,
    DRIVER_NOTIFICATION_PORT,
  ],
})
export class DriverModule {}
