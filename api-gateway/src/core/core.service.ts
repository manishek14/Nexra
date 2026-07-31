import { CORE_SERVICE } from '../shared/constant/microservices-name';
import { Inject, Injectable } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class CoreService {
  constructor(
    @Inject(CORE_SERVICE)
    private readonly coreClient: ClientProxy,
  ) {}

  async send<T>(pattern: string, data: any = {}): Promise<T> {
    return firstValueFrom(this.coreClient.send(pattern, data));
  }
}