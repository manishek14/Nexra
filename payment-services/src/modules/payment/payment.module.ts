// payment-service/src/modules/payment/payment.module.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bull';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { PaymentController } from './payment.controller';
import { PaymentService } from './payment.service';
import { PaymentProcessor } from '../processors/payment.processor';
import { ZibalPaymentAdapter } from '../infrastructure/zibal-payment.adapter';
import { Payment } from '../domain/payment.entity';
import { MellatPaymentAdapter } from '../infrastructure/mellat-payment.adapter';

@Module({
  imports: [
    ConfigModule,
    TypeOrmModule.forFeature([Payment]),
    BullModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        redis: {
          host: configService.get<string>('REDIS_HOST', 'localhost'),
          port: configService.get<number>('REDIS_PORT', 6379),
        },
      }),
    }),
    BullModule.registerQueue({
      name: 'payment-queue',
    }),
    HttpModule,
  ],
  controllers: [PaymentController],
  providers: [PaymentService, PaymentProcessor, ZibalPaymentAdapter, MellatPaymentAdapter],
  exports: [PaymentService],
})
export class PaymentModule {}