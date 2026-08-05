import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { lastValueFrom } from 'rxjs';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Payment } from '../domain/payment.entity';
import { PaymentStatus } from '../domain/payment-status.enum';

@Injectable()
export class ZibalPaymentAdapter {
  private readonly merchantCode: string;
  private readonly baseUrl: string;
  private readonly callbackUrl: string;

  constructor(
    private configService: ConfigService,
    private httpService: HttpService,
    @InjectQueue('payment-queue') private paymentQueue: Queue,
    @InjectRepository(Payment)
    private paymentRepo: Repository<Payment>,
  ) {
    this.merchantCode = this.configService.get<string>('ZIBAL_MERCHANT_CODE') || 'zibal';
    this.baseUrl = this.configService.get<string>('ZIBAL_BASE_URL') || 'https://gateway.zibal.ir/v1';
    this.callbackUrl = this.configService.get<string>('ZIBAL_CALLBACK_URL') || 'http://localhost:3000/payment/verify';
  }

  async requestPayment(data: {
    orderId: number;
    userId: number;
    amount: number;
    description?: string;
  }) {
    const url = `${this.baseUrl}/request`;

    const payment = this.paymentRepo.create({
      orderId: data.orderId,
      userId: data.userId,
      amount: data.amount,
      status: PaymentStatus.PENDING,
    });
    await this.paymentRepo.save(payment);

    const payload = {
      merchant: this.merchantCode,
      amount: data.amount,
      callbackUrl: this.callbackUrl,
      description: data.description || '',
    };

    try {
      const response = await lastValueFrom(
        this.httpService.post(url, payload),
      );

      if (response.data.result !== 100) {
        payment.status = PaymentStatus.FAILED;
        await this.paymentRepo.save(payment);
        throw new BadRequestException(
          `خطا در اتصال به درگاه: ${response.data.message}`,
        );
      }

      payment.trackId = response.data.trackId;
      payment.authority = response.data.trackId.toString();
      payment.providerResponse = response.data;
      await this.paymentRepo.save(payment);

      await this.paymentQueue.add(
        'process-payment',
        {
          paymentId: payment.id,
          trackId: response.data.trackId,
          orderId: data.orderId,
          userId: data.userId,
        },
        {
          attempts: 3,
          backoff: 5000,
        },
      );

      return {
        paymentId: payment.id,
        trackId: response.data.trackId,
        paymentUrl: `https://gateway.zibal.ir/start/${response.data.trackId}`,
      };
    } catch (error) {
      console.log(`Zibal request error:`, error);
      payment.status = PaymentStatus.FAILED;
      await this.paymentRepo.save(payment);
      throw error;
    }
  }

  async verifyPayment(trackId: number) {
    const payment = await this.paymentRepo.findOne({
      where: { trackId },
    });

    if (!payment) {
      throw new BadRequestException('تراکنش یافت نشد');
    }

    if (payment.status === PaymentStatus.PAID) {
      return { success: true, message: 'پرداخت قبلاً تایید شده است' };
    }

    try {
      const response = await lastValueFrom(
        this.httpService.post(`${this.baseUrl}/verify`, {
          merchant: this.merchantCode,
          trackId,
        }),
      );

      if (response.data.result === 100) {
        payment.status = PaymentStatus.PAID;
        payment.paidAt = new Date();
        payment.providerResponse = response.data;
        await this.paymentRepo.save(payment);

        await this.paymentQueue.add(
          'payment-success',
          {
            paymentId: payment.id,
            orderId: payment.orderId,
            userId: payment.userId,
            trackId,
          },
          { attempts: 3 },
        );

        return {
          success: true,
          paymentId: payment.id,
          orderId: payment.orderId,
          refNumber : payment.refNumber,
          message: 'پرداخت با موفقیت انجام شد',
        };
      } else {
        payment.status = PaymentStatus.FAILED;
        payment.providerResponse = response.data;
        await this.paymentRepo.save(payment);

        return {
          success: false,
          message: response.data.message || 'پرداخت ناموفق بود',
        };
      }
    } catch (error) {
      console.log(`Zibal verify error:`, error);
      payment.status = PaymentStatus.FAILED;
      await this.paymentRepo.save(payment);
      throw error;
    }
  }

  async refundPayment(trackId: number, amount?: number, desceription? : string) {
    const payment = await this.paymentRepo.findOne({
      where: { trackId },
    });

    if (!payment) {
      throw new BadRequestException('تراکنش یافت نشد');
    }

    if (payment.status !== PaymentStatus.PAID) {
      throw new BadRequestException('فقط پرداخت‌های موفق قابل بازگشت هستند');
    }

    try {
      const response = await lastValueFrom(
        this.httpService.post(`${this.baseUrl}/refund`, {
          merchant: this.merchantCode,
          trackId,
          amount: amount || payment.amount,
          description: desceription,
        }),
      );

      if (response.data.result === 100) {
        payment.status = PaymentStatus.REFUNDED;
        payment.providerResponse = response.data;
        await this.paymentRepo.save(payment);

        return {
          success: true,
          paymentId: payment.id,
          message: 'بازگشت وجه با موفقیت انجام شد',
        };
      }

      return {
        success: false,
        message: response.data.message || 'بازگشت وجه ناموفق بود',
      };
    } catch (error) {
      console.log(`Zibal refund error:`, error);
      throw error;
    }
  }
}