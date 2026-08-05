import { Inject, Injectable } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { TAXI_SERVICE } from '../shared/constant/microservices-name';

@Injectable()
export class EstimationGatewayService {
  constructor(
    @Inject(TAXI_SERVICE)
    private readonly taxiClient: ClientProxy,
  ) {}

  async estimateFare(dto: any): Promise<any> {
    return firstValueFrom(this.taxiClient.send('estimation_fare', dto));
  }
}
