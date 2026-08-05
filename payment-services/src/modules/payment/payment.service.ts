import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Payment } from '../domain/payment.entity';
import { PaymentStatus } from '../domain/payment-status.enum';
import { PaymentProvider } from '../domain/payment-provider.enum';
import { ZibalPaymentAdapter } from '../infrastructure/zibal-payment.adapter';
import { MellatPaymentAdapter } from '../infrastructure/mellat-payment.adapter';
import { CreatePaymentDto, VerifyPaymentDto, RefundPaymentDto } from '../dto/payment.dto';

@Injectable()
export class PaymentService {
  constructor(
    @InjectRepository(Payment)
    private paymentRepo: Repository<Payment>,
    private zibalAdapter: ZibalPaymentAdapter,
    private mellatAdapter: MellatPaymentAdapter,
  ) {}

  private generateUniqueOrderId(): number {
    const now = Date.now();
    const tsPart = String(now).slice(-5);
    const randPart = String(Math.floor(10000 + Math.random() * 90000));
    return Number(tsPart + randPart);
  }

  async requestPayment(dto: CreatePaymentDto) {
  let orderId = dto.orderId;

  if (!orderId) {
    orderId = this.generateUniqueOrderId();
  }
  
  let existing = await this.paymentRepo.findOne({
    where: { orderId, provider: dto.provider },
  });
  
  while (existing) {
    orderId = this.generateUniqueOrderId();
    existing = await this.paymentRepo.findOne({
      where: { orderId, provider: dto.provider },
    });
  }

  const payment = this.paymentRepo.create({
    orderId,
    userId: dto.userId,
    amount: dto.amount,
    provider: dto.provider,
    description: dto.description,
    status: PaymentStatus.PENDING,
  });
  await this.paymentRepo.save(payment);

  let result : any;
  switch (dto.provider) {
    case PaymentProvider.ZIBAL:
      result = await this.zibalAdapter.requestPayment({
        orderId,
        userId: dto.userId,
        amount: dto.amount,
        description: dto.description,
      });
      break;
    case PaymentProvider.MELLAT:
      result = await this.mellatAdapter.requestPayment({
        orderId,
        userId: dto.userId,
        amount: dto.amount,
        description: dto.description,
        mobile: dto.mobile,
        nationalCode: dto.nationalCode,
      });
      break;
    default:
      throw new BadRequestException(`درگاه ${dto.provider} پشتیبانی نمی‌شود`);
  }

  payment.trackId = result.trackId || result.refId;
  payment.authority = result.refId || result.trackId?.toString();
  payment.providerResponse = result;
  await this.paymentRepo.save(payment);

  return {
    paymentId: payment.id,
    trackId: result.trackId,
    refId: result.refId,
    paymentUrl: result.paymentUrl,
    provider: dto.provider,
    orderId,
  };
}

  async verifyPayment(dto: VerifyPaymentDto) {
    let payment : Payment | null = null;
    if (dto.orderId) {
      payment = await this.paymentRepo.findOne({
        where: { orderId: dto.orderId, provider: dto.provider },
      });
    } else if (dto.trackId) {
      payment = await this.paymentRepo.findOne({
        where: { trackId: dto.trackId, provider: dto.provider },
      });
    } else {
      throw new BadRequestException('orderId یا trackId الزامی است');
    }

    if (!payment) {
      const identifier = dto.orderId || `trackId ${dto.trackId}`;
      const errorMsg = `پرداخت با شناسه ${identifier} یافت نشد`;
      console.log(`error: ${errorMsg}`);
      throw new BadRequestException(errorMsg);
    }

    if (payment.status === PaymentStatus.PAID) {
      return { success: true, message: 'پرداخت قبلاً تایید شده است', paymentId: payment.id };
    }

    let result : any;
    
    switch (dto.provider) {
      case PaymentProvider.ZIBAL:
        if (!dto.trackId) {
          throw new BadRequestException('trackId برای Zibal الزامی است');
        }
        result = await this.zibalAdapter.verifyPayment(dto.trackId);
        break;
        
      case PaymentProvider.MELLAT:
        if (!dto.saleOrderId || !dto.saleReferenceId) {
          throw new BadRequestException('saleOrderId و saleReferenceId برای Mellat الزامی است');
        }
        result = await this.mellatAdapter.verifyPayment({
          orderId: payment.orderId,
          saleOrderId: dto.saleOrderId,
          saleReferenceId: dto.saleReferenceId,
          refId: dto.refId,
        });
        break;
        
      default:
        throw new BadRequestException(`درگاه ${dto.provider} پشتیبانی نمی‌شود`);
    }

    if (result.success) {
      payment.status = PaymentStatus.PAID;
      payment.paidAt = new Date();
      payment.refNumber = result.refNumber || dto.saleReferenceId?.toString();
      payment.providerResponse = result;
      await this.paymentRepo.save(payment);
    } else {
      console.log("❌ result is not successful!");
      
      payment.status = PaymentStatus.FAILED;
      await this.paymentRepo.save(payment);
      throw new BadRequestException(result.message || 'تایید پرداخت ناموفق بود');
    }

    const response = {
      success: true,
      paymentId: payment.id,
      orderId: payment.orderId,
      refNumber: payment.refNumber,
    };
    
    return response;
  }

  async refundPayment(dto: RefundPaymentDto) {
    const payment = await this.paymentRepo.findOne({
      where: { orderId: dto.orderId, provider: dto.provider },
    });

    if (!payment) {
      throw new BadRequestException('پرداخت یافت نشد');
    }

    if (payment.status !== PaymentStatus.PAID) {
      throw new BadRequestException('فقط پرداخت‌های موفق قابل استرداد هستند');
    }

    let result : any;
    switch (dto.provider) {
      case PaymentProvider.ZIBAL:
        if (!dto.trackId) throw new BadRequestException('trackId برای Zibal الزامی است');
        result = await this.zibalAdapter.refundPayment(dto.trackId, dto.amount, dto.description);
        break;
      case PaymentProvider.MELLAT:
        if (!dto.saleOrderId || !dto.saleReferenceId) {
          throw new BadRequestException('saleOrderId و saleReferenceId برای Mellat الزامی است');
        }
        result = await this.mellatAdapter.refundPayment({
          orderId: dto.orderId,
          saleOrderId: dto.saleOrderId,
          saleReferenceId: dto.saleReferenceId,
          amount: dto.amount,
        });
        break;
      default:
        throw new BadRequestException(`درگاه ${dto.provider} پشتیبانی نمی‌شود`);
    }

    if (result.success) {
      payment.status = PaymentStatus.REFUNDED;
      payment.providerResponse = result;
      await this.paymentRepo.save(payment);
    }

    return result;
  }
}