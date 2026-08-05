import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Payment } from '../domain/payment.entity';
import { PaymentStatus } from '../domain/payment-status.enum';
import { PaymentProvider } from '../domain/payment-provider.enum';
import * as soap from 'soap';

@Injectable()
export class MellatPaymentAdapter {
  private readonly terminalId: string;
  private readonly userName: string;
  private readonly userPassword: string;
  private readonly wsdlUrl: string;
  private readonly callbackUrl: string;
  private readonly gatewayUrl: string;
  private readonly isTestMode: boolean;

  constructor(
    private configService: ConfigService,
    @InjectQueue('payment-queue') private paymentQueue: Queue,
    @InjectRepository(Payment)
    private paymentRepo: Repository<Payment>,
  ) {
    this.isTestMode = this.configService.get('MELLAT_TEST_MODE', 'true') === 'true';

    if (this.isTestMode) {
      this.terminalId = this.configService.get('MELLAT_TERMINAL_ID_TEST') || '105329222';
      this.userName = this.configService.get('MELLAT_USERNAME_TEST') || 'btpass';
      this.userPassword = this.configService.get('MELLAT_PASSWORD_TEST') || '12345';
      this.wsdlUrl = this.configService.get('MELLAT_WSDL_URL_TEST') ||
        'https://sandbox.banktest.ir/mellat/bpm.shaparak.ir/pgwchannel/services/pgw?wsdl';
      this.gatewayUrl = this.configService.get('MELLAT_GATEWAY_URL_TEST') ||
        'https://sandbox.banktest.ir/mellat/bpm.shaparak.ir/pgwchannel/startpay.mellat';
    } else {
      this.terminalId = this.configService.get('MELLAT_TERMINAL_ID') || '105329222';
      this.userName = this.configService.get('MELLAT_USERNAME') || 'btpass';
      this.userPassword = this.configService.get('MELLAT_PASSWORD') || '12345';
      this.wsdlUrl = this.configService.get('MELLAT_WSDL_URL') ||
        'https://bpm.shaparak.ir/pgwchannel/services/pgw?wsdl';
      this.gatewayUrl = this.configService.get('MELLAT_GATEWAY_URL') ||
        'https://bpm.shaparak.ir/pgwchannel/startpay.mellat';
    }

    this.callbackUrl = this.configService.get('MELLAT_CALLBACK_URL') ||
      'http://localhost:3000/payment/verify';

    console.log(`Mellat Adapter: ${this.isTestMode ? 'TEST' : 'PRODUCTION'}`);
    console.log(`Terminal: ${this.terminalId}`);
    console.log(`WSDL: ${this.wsdlUrl}`);
  }

  async requestPayment(data: { orderId: number; userId: number; amount: number; description?: string; mobile?: string; nationalCode?: string }) {
    const payment = await this.paymentRepo.findOne({
      where: { orderId: data.orderId, provider: PaymentProvider.MELLAT },
    });

    if (!payment) {
      throw new BadRequestException('پرداخت یافت نشد');
    }

    const now = new Date();
    const localDate = this.toPersianDate(now);
    const localTime = this.toPersianTime(now);

    payment.mellatOrderId = data.orderId;
    await this.paymentRepo.save(payment);

    const params = {
      terminalId: this.terminalId,
      userName: this.userName,
      userPassword: this.userPassword,
      orderId: data.orderId,
      amount: data.amount,
      localDate,
      localTime,
      additionalData: data.description || '',
      callBackUrl: this.callbackUrl,
      payerId: data.mobile || '0',
    };

    try {
      const client = await soap.createClientAsync(this.wsdlUrl);
      const result = await client.bpPayRequestAsync(params);
      const response = result[0];
      const resCode = response.return;

      if (resCode === '0') {
        const refId = response.refId || response.return?.split(',')[1];
        payment.trackId = Number(refId);
        payment.authority = refId;
        payment.providerResponse = response;
        await this.paymentRepo.save(payment);

        await this.paymentQueue.add('process-payment', {
          paymentId: payment.id,
          trackId: refId,
          orderId: data.orderId,
          userId: data.userId,
        }, { attempts: 3, backoff: 5000 });

        return {
          success: true,
          paymentId: payment.id,
          refId,
          paymentUrl: this.gatewayUrl,
          orderId: data.orderId,
        };
      }

      payment.status = PaymentStatus.FAILED;
      payment.providerResponse = response;
      await this.paymentRepo.save(payment);
      throw new BadRequestException(`خطا: ${this.getErrorMessage(resCode)} (کد ${resCode})`);
    } catch (error: any) {
      console.log(`Mellat request error:`, error);
      payment.status = PaymentStatus.FAILED;
      await this.paymentRepo.save(payment);
      throw new BadRequestException(error.message || 'خطا در اتصال به بانک ملت');
    }
  }

  async verifyPayment(data: { orderId: number; saleOrderId: number; saleReferenceId: number; refId?: string }) {
    const payment = await this.paymentRepo.findOne({
      where: { orderId: data.orderId, provider: PaymentProvider.MELLAT },
    });

    if (!payment) {
      throw new BadRequestException('پرداخت یافت نشد');
    }

    if (payment.status === PaymentStatus.PAID) {
      return { success: true, message: 'پرداخت قبلاً تایید شده است' };
    }

    const params = {
      terminalId: this.terminalId,
      userName: this.userName,
      userPassword: this.userPassword,
      orderId: payment.mellatOrderId?.toString() || data.orderId.toString(),
      saleOrderId: data.saleOrderId.toString(),
      saleReferenceId: data.saleReferenceId.toString(),
    };

    try {
      const client = await soap.createClientAsync(this.wsdlUrl);
      const result = await client.bpVerifyRequestAsync(params);
      const resCode = result[0].return;

      if (resCode === '0') {
        payment.status = PaymentStatus.PAID;
        payment.paidAt = new Date();
        payment.refNumber = data.saleReferenceId.toString();
        payment.providerResponse = result[0];
        await this.paymentRepo.save(payment);

        await this.paymentQueue.add('payment-success', {
          paymentId: payment.id,
          orderId: data.orderId,
          userId: payment.userId,
          trackId: data.saleReferenceId,
          refNumber: data.saleReferenceId.toString(),
        }, { attempts: 3 });

        return {
          success: true,
          paymentId: payment.id,
          orderId: data.orderId,
          refNumber: data.saleReferenceId,
        };
      }

      throw new BadRequestException(`تایید پرداخت ناموفق: ${this.getErrorMessage(resCode)} (کد ${resCode})`);
    } catch (error: any) {
      console.log(`Mellat verify error:`, error);
      throw new BadRequestException(error.message || 'خطا در تایید پرداخت');
    }
  }

  async refundPayment(data: { orderId: number; saleOrderId: number; saleReferenceId: number; amount: number }) {
    const payment = await this.paymentRepo.findOne({
      where: { orderId: data.orderId, provider: PaymentProvider.MELLAT },
    });

    if (!payment) {
      throw new BadRequestException('پرداخت یافت نشد');
    }

    if (payment.status !== PaymentStatus.PAID) {
      throw new BadRequestException('فقط پرداخت‌های موفق قابل استرداد هستند');
    }

    const params = {
      terminalId: this.terminalId,
      userName: this.userName,
      userPassword: this.userPassword,
      orderId: payment.mellatOrderId?.toString() || data.orderId.toString(),
      saleOrderId: data.saleOrderId.toString(),
      saleReferenceId: data.saleReferenceId.toString(),
      refundAmount: data.amount,
    };

    try {
      const client = await soap.createClientAsync(this.wsdlUrl);
      const result = await client.bpRefundRequestAsync(params);
      const resCode = result[0].return;

      if (resCode === '0') {
        payment.status = PaymentStatus.REFUNDED;
        payment.providerResponse = result[0];
        await this.paymentRepo.save(payment);
        return { success: true, message: 'بازگشت وجه با موفقیت انجام شد' };
      }

      throw new BadRequestException(`بازگشت وجه ناموفق: ${this.getErrorMessage(resCode)} (کد ${resCode})`);
    } catch (error: any) {
      console.log(`Mellat refund error:`, error);
      throw new BadRequestException(error.message || 'خطا در بازگشت وجه');
    }
  }

  private toPersianDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}${month}${day}`;
  }

  private toPersianTime(date: Date): string {
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    return `${hours}${minutes}${seconds}`;
  }

  private getErrorMessage(code: string): string {
    const errors: Record<string, string> = {
      '0': 'تراکنش با موفقیت انجام شد',
      '11': 'شماره کارت نامعتبر است',
      '12': 'موجودی کافی نیست',
      '13': 'رمز نادرست است',
      '14': 'تعداد دفعات وارد کردن رمز بیش از حد مجاز است',
      '21': 'شناسه سفارش تکراری یا نامعتبر است (orderId باید یکتا باشد)',
      '33': 'شناسه پذیرنده نامعتبر است',
      '34': 'نام کاربری یا رمز عبور اشتباه است',
      '35': 'شماره پایانه نامعتبر است',
      '36': 'مبلغ تراکنش بیشتر از سقف مجاز است',
      '37': 'آدرس بازگشت نامعتبر است',
      '38': 'تاریخ یا ساعت نامعتبر است',
      '39': 'پارامترهای ورودی نامعتبر است',
    };
    return errors[code] || `خطای ناشناخته (کد ${code})`;
  }
}
