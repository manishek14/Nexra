import { Process, Processor } from '@nestjs/bull';
import { Job } from 'bull';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Payment } from '../domain/payment.entity';
import { PaymentStatus } from '../domain/payment-status.enum';
import { RpcException } from '@nestjs/microservices';

@Processor('payment-queue')
export class PaymentProcessor {
  constructor(
    @InjectRepository(Payment)
    private paymentRepo: Repository<Payment>,
  ) {}

  @Process('process-payment')
  async processPayment(job: Job<{
    paymentId: string;
    trackId: number;
    orderId: number;
    userId: number;
  }>) {
    const payment = await this.paymentRepo.findOne({
      where: { id: job.data.paymentId },
    });

    if (!payment) throw new RpcException(`Payment ${job.data.paymentId} not found`);

    if (payment.status === PaymentStatus.PENDING) throw new RpcException(``);


    return job.data;
  }

  @Process('payment-success')
  async paymentSuccess(job: Job<{
    paymentId: string;
    orderId: number;
    userId: number;
    trackId: number;
    refNumber: string;
  }>) {
    const payment = await this.paymentRepo.findOne({
      where: { id: job.data.paymentId },
    });

    if (!payment) {
      throw new RpcException(`Payment ${job.data.paymentId} not found`);
    }

    return job.data;
  }

  @Process('payment-failed')
  async paymentFailed(job: Job<{
    paymentId: string;
    orderId: number;
    userId: number;
    reason: string;
  }>) {
    const payment = await this.paymentRepo.findOne({
      where: { id: job.data.paymentId },
    });

    if (!payment) throw new RpcException(`Payment ${job.data.paymentId} not found`);
    

    payment.status = PaymentStatus.FAILED;
    await this.paymentRepo.save(payment);

    return job.data;
  }

  @Process('refund-success')
  async refundSuccess(job: Job<{
    paymentId: string;
    refundId: string;
    amount: number;
  }>) {
    const payment = await this.paymentRepo.findOne({
      where: { id: job.data.paymentId },
    });

    if (!payment) return new RpcException(`Payment ${job.data.paymentId} not found`);

    payment.status = PaymentStatus.REFUNDED;
    await this.paymentRepo.save(payment);


    return job.data;
  }

  @Process('cleanup-expired')
  async cleanupExpired(job: Job) {
    const expiryTime = new Date();
    expiryTime.setMinutes(expiryTime.getMinutes() - 30);

    const expiredPayments = await this.paymentRepo
      .createQueryBuilder('payment')
      .where('payment.status = :status', { status: PaymentStatus.PENDING })
      .andWhere('payment.createdAt < :expiryTime', { expiryTime })
      .getMany();

    if (expiredPayments.length === 0) throw new RpcException("")

    for (const payment of expiredPayments) {
      payment.status = PaymentStatus.CANCELLED;
      await this.paymentRepo.save(payment);
    }
  }
}