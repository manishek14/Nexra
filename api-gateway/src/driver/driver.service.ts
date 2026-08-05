import { Inject, Injectable } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { TAXI_SERVICE } from '../shared/constant/microservices-name';

@Injectable()
export class DriverGatewayService {
  constructor(
    @Inject(TAXI_SERVICE)
    private readonly taxiClient: ClientProxy,
  ) {}

  async register(dto: any): Promise<any> {
    return firstValueFrom(this.taxiClient.send('driver_register', dto));
  }

  async updateLocation(driverId: number, userId: number, lat: number, lng: number): Promise<any> {
    return firstValueFrom(
      this.taxiClient.send('driver_update_location', { driverId, userId, lat, lng }),
    );
  }

  async setOffline(driverId: number): Promise<any> {
    return firstValueFrom(this.taxiClient.send('driver_set_offline', { driverId }));
  }

  async findNearby(lat: number, lng: number, radiusKm: number, limit = 10): Promise<any> {
    return firstValueFrom(
      this.taxiClient.send('driver_find_nearby', { lat, lng, radiusKm, limit }),
    );
  }
}
