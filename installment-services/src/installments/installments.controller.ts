import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { InstallmentsService } from './installments.service';
import { CreateInstallmentDto } from './dto/create-installment.dto';
import { PayInstallmentDto } from './dto/pay-installment.dto';

@Controller()
export class InstallmentsController {
  constructor(private readonly installmentsService: InstallmentsService) {}

  @MessagePattern('installment_create_request')
  createRequest(@Payload() payload: CreateInstallmentDto) {
    return this.installmentsService.createRequest(payload);
  }

  @MessagePattern('installment_get_user_plans')
  getUserPlans(@Payload() payload: { userId: number }) {
    return this.installmentsService.findPlansByUserId(payload.userId);
  }

  @MessagePattern('installment_get_plan')
  getPlan(@Payload() payload: { id: number }) {
    return this.installmentsService.findPlanById(payload.id);
  }

  @MessagePattern('installment_approve_plan')
  approvePlan(@Payload() payload: { id: number }) {
    return this.installmentsService.approvePlan(payload.id);
  }

  @MessagePattern('installment_reject_plan')
  rejectPlan(@Payload() payload: { id: number }) {
    return this.installmentsService.rejectPlan(payload.id);
  }

  @MessagePattern('installment_get_payment')
  getPayment(@Payload() payload: { paymentId: number; userId: number }) {
    return this.installmentsService.getPayment(
      payload.paymentId,
      payload.userId,
    );
  }

  @MessagePattern('installment_pay_installment')
  payInstallment(@Payload() payload: PayInstallmentDto) {
    return this.installmentsService.payInstallment(
      payload.paymentId,
      payload.userId,
    );
  }
}
