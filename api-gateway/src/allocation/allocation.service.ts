import { Inject, Injectable } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { TAXI_SERVICE } from '../shared/constant/microservices-name';

@Injectable()
export class AllocationGatewayService {
  constructor(
    @Inject(TAXI_SERVICE)
    private readonly taxiClient: ClientProxy,
  ) {}

  async broadcastRide(dto: any): Promise<any> {
    const payload = {
      ...dto,
      rideId: parseInt(dto.rideId, 10),
    };
    
    return firstValueFrom(this.taxiClient.send('allocation_broadcast', payload));
  }

  async acceptRide(rideId: string, driverId: number, userId: number): Promise<any> {
    const payload = {
      rideId: parseInt(rideId, 10),
      driverId,
      userId,
    };
    
    return firstValueFrom(this.taxiClient.send('allocation_accept', payload));
  }
}