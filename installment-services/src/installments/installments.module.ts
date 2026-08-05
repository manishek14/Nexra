import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InstallmentPlan } from '../entities/installment-plan.entity';
import { InstallmentPayment } from '../entities/installment-payment.entity';
import { InstallmentsController } from './installments.controller';
import { InstallmentsService } from './installments.service';

@Module({
  imports: [TypeOrmModule.forFeature([InstallmentPlan, InstallmentPayment])],
  controllers: [InstallmentsController],
  providers: [InstallmentsService],
})
export class InstallmentsModule {}
