import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { typeOrmConfig } from './config/typeorm.config';
import { TaxiModule } from './modules/taxi/taxi.module';
import { EstimationModule } from './modules/estimation/estimation.module';
import { DriverModule } from './modules/driver/driver.module';
import { AllocationModule } from './modules/allocation/allocation.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRootAsync(typeOrmConfig),
    TaxiModule,
    EstimationModule,
    DriverModule,
    AllocationModule,
  ],
})
export class AppModule {}
