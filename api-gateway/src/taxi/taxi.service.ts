import { Inject, Injectable } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { TAXI_SERVICE } from '../shared/constant/microservices-name';

@Injectable()
export class TaxiGatewayService {
  constructor(
    @Inject(TAXI_SERVICE)
    private readonly taxiClient: ClientProxy,
  ) {}

  /**
   * ارسال پیام به taxi-service از طریق TCP
   * @param pattern نام الگوی پیام (مثلاً 'ride_create')
   * @param data داده‌ی ارسالی
   */
  async send<T>(pattern: string, data: any = {}): Promise<T> {
    return firstValueFrom(this.taxiClient.send(pattern, data));
  }
}
