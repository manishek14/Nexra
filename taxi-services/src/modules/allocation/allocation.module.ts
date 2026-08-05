import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AllocationController } from './allocation.controller';
import { BroadcastRideOfferUseCase, AcceptRideUseCase } from './application/allocation.usecases';
import { ALLOCATION_PORT } from './domain/ports/allocation.port';
import { RedisAllocationAdapter } from './infrastructure/redis-allocation.adapter';
import { DriverModule } from '../driver/driver.module';
import { TaxiModule } from '../taxi/taxi.module';
import { Ride } from '../taxi/entities/ride.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Ride]), DriverModule, TaxiModule],
  controllers: [AllocationController],
  providers: [
    BroadcastRideOfferUseCase,
    AcceptRideUseCase,
    { provide: ALLOCATION_PORT, useClass: RedisAllocationAdapter },
  ],
  exports: [BroadcastRideOfferUseCase, AcceptRideUseCase],
})
export class AllocationModule {}
