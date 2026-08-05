import { Inject, Injectable } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { PAYMENT_SERVICE } from '../shared/constant/microservices-name';
import { VerifyPaymentDto } from './dto/payment.dto';
import { PaymentProvider } from '@/shared/enums/payment-provider.enum';

@Injectable()
export class PaymentService {
  constructor(
    @Inject(PAYMENT_SERVICE)
    private readonly paymentClient: ClientProxy,
  ) {}

  async send<T>(pattern: string, data: any = {}): Promise<T> {
    try {
      const result = await firstValueFrom(this.paymentClient.send(pattern, data));
      return result;
    } catch (error: any) {
      throw error;
    }
  }

  async createPayment(dto: any): Promise<any> {
    return this.send('payment_create', dto);
  }

  async verifyPayment(dto: VerifyPaymentDto): Promise<any> {
    if (typeof dto === 'number') {
      dto = {
        trackId: dto,
        provider: PaymentProvider.ZIBAL,
      };
    }
    
    if (!dto.provider) {
      throw new Error('provider الزامی است');
    }
    
    if (!dto.orderId && !dto.trackId) {
      throw new Error('orderId یا trackId الزامی است');
    }
     
    return this.send('payment_verify', dto);
  }

  async refundPayment(dto: any): Promise<any> {
    return this.send('payment_refund', dto);
  }
}