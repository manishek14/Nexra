import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { CoreModule } from './core/core.module';
import { TaxiModule } from './taxi/taxi.module';
import { EstimationModule } from './estimation/estimation.module';
import { DriverGatewayModule } from './driver/driver.module';
import { AllocationModule } from './allocation/allocation.module';
import { RealtimeModule } from './realtime/realtime.module';
import { APP_GUARD } from '@nestjs/core';
import { JwtAuthGuard } from './core/guards/jwtAuth.guard';
import { PaymentModule } from './payment/payment.module';
import { FoodModule } from './food/food.module';
import { InstallmentModule } from './installment/installment.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    CoreModule,
    TaxiModule,
    EstimationModule,
    DriverGatewayModule,
    AllocationModule,
    RealtimeModule,
    PaymentModule,
    FoodModule,
    InstallmentModule
  ],

  providers: [
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
  ],
})
export class AppModule {}
