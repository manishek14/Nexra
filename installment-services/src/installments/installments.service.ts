import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InstallmentPlan } from '../entities/installment-plan.entity';
import { InstallmentPayment } from '../entities/installment-payment.entity';
import { CreateInstallmentDto } from './dto/create-installment.dto';
import { addMonths } from 'date-fns';

@Injectable()
export class InstallmentsService {
  constructor(
    @InjectRepository(InstallmentPlan)
    private readonly planRepo: Repository<InstallmentPlan>,
    @InjectRepository(InstallmentPayment)
    private readonly paymentRepo: Repository<InstallmentPayment>,
  ) {}

  /** ثبت درخواست خرید قسطی (هنوز دفترچه صادر نشده) */
  async createRequest(dto: CreateInstallmentDto): Promise<InstallmentPlan> {
    const monthlyAmount = Number((dto.totalAmount / dto.months).toFixed(2));

    const plan = this.planRepo.create({
      userId: dto.userId,
      productName: dto.productName,
      totalAmount: dto.totalAmount,
      months: dto.months,
      monthlyAmount,
      status: 'PENDING',
      approvedAt: null,
    });

    return this.planRepo.save(plan);
  }

  /** لیست طرح‌های قسطی یک کاربر */
  async findPlansByUserId(userId: number): Promise<InstallmentPlan[]> {
    return this.planRepo.find({
      where: { userId },
      relations: ['payments'],
      order: { createdAt: 'DESC' },
    });
  }

  async findPlanById(id: number): Promise<InstallmentPlan> {
  const plan = await this.planRepo.findOne({
    where: { id },
    relations: ['payments'],
  });
  if (!plan) {
    throw new NotFoundException(`Installment plan with id ${id} not found`);
  }
  plan.payments.sort((a, b) => a.installmentNumber - b.installmentNumber);
  return plan;
}

  /** تایید درخواست و صدور دفترچه قسط */
  async approvePlan(id: number): Promise<InstallmentPlan> {
    const plan = await this.findPlanById(id);

    if (plan.status !== 'PENDING') {
      throw new BadRequestException('Only PENDING plans can be approved');
    }

    const payments: InstallmentPayment[] = [];
    const baseMonthly = Number(plan.monthlyAmount);
    let remaining = Number(plan.totalAmount);
    const now = new Date();

    for (let i = 1; i <= plan.months; i++) {
      const amount =
        i === plan.months
          ? Number(remaining.toFixed(2))
          : Number(baseMonthly.toFixed(2));
      remaining -= amount;

      const dueDate = addMonths(now, i);

      payments.push(
        this.paymentRepo.create({
          planId: plan.id,
          installmentNumber: i,
          amount,
          dueDate,
          status: 'UNPAID',
          paidAt: null,
        }),
      );
    }

    await this.paymentRepo.save(payments);
    plan.status = 'ACTIVE';
    plan.approvedAt = now;
    await this.planRepo.save(plan);

    return this.findPlanById(plan.id);
  }

  /** رد درخواست قسطی */
  async rejectPlan(id: number): Promise<InstallmentPlan> {
    const plan = await this.findPlanById(id);

    if (plan.status !== 'PENDING') {
      throw new BadRequestException('Only PENDING plans can be rejected');
    }

    plan.status = 'REJECTED';
    return this.planRepo.save(plan);
  }

  /** اطلاعات یک قسط (برای پرداخت در Gateway) */
  async getPayment(paymentId: number, userId: number) {
    const payment = await this.paymentRepo.findOne({
      where: { id: paymentId },
      relations: ['plan'],
    });

    if (!payment) {
      throw new NotFoundException(`Payment with id ${paymentId} not found`);
    }
    if (payment.plan.userId !== userId) {
      throw new BadRequestException('Payment does not belong to this user');
    }
    if (payment.plan.status !== 'ACTIVE') {
      throw new BadRequestException('Plan is not active');
    }

    return {
      id: payment.id,
      planId: payment.planId,
      userId: payment.plan.userId,
      productName: payment.plan.productName,
      installmentNumber: payment.installmentNumber,
      amount: Number(payment.amount),
      status: payment.status,
      dueDate: payment.dueDate,
    };
  }

  /** ثبت پرداخت قسط (بعد از برداشت از کیف‌پول در Gateway) */
  async payInstallment(paymentId: number, userId: number) {
    const payment = await this.paymentRepo.findOne({
      where: { id: paymentId },
      relations: ['plan'],
    });

    if (!payment) {
      throw new NotFoundException(`Payment with id ${paymentId} not found`);
    }
    if (payment.plan.userId !== userId) {
      throw new BadRequestException('Payment does not belong to this user');
    }
    if (payment.status === 'PAID') {
      throw new BadRequestException('This installment is already paid');
    }
    if (payment.plan.status !== 'ACTIVE') {
      throw new BadRequestException('Plan is not active');
    }

    payment.status = 'PAID';
    payment.paidAt = new Date();
    await this.paymentRepo.save(payment);

    const unpaidCount = await this.paymentRepo.count({
      where: { planId: payment.planId, status: 'UNPAID' },
    });

    if (unpaidCount === 0) {
      payment.plan.status = 'COMPLETED';
      await this.planRepo.save(payment.plan);
    }

    return {
      payment,
      planStatus: payment.plan.status,
      remainingUnpaid: unpaidCount,
    };
  }
}
