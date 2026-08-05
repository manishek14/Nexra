import { Injectable, Logger } from '@nestjs/common';
import { RedisService } from '../../../config/redis/redis.service';
import { DriverNotificationPort, RideOffer } from '../domain/ports/driver-notification.port';

@Injectable()
export class RedisDriverNotificationAdapter implements DriverNotificationPort {

  constructor(private readonly redis: RedisService) {}

  async sendRideOffer(driverId: string, offer: RideOffer): Promise<void> {
    const channel = `driver:offer:${driverId}`;
    await this.redis.publish(channel, {
      type: 'RIDE_OFFER',
      driverId,
      payload: offer,
    });
  }

  async broadcastRideOffer(driverIds: string[], offer: RideOffer): Promise<void> {
    const promises = driverIds.map((id) => this.sendRideOffer(id, offer));
    await Promise.all(promises);
  }

  async notifyOfferClosed(driverIds: string[], rideId: string, acceptedByDriverId?: string): Promise<void> {
    const message = {
      type: 'RIDE_OFFER_CLOSED',
      rideId,
      acceptedByDriverId,
      timestamp: Date.now(),
    };

    const promises = driverIds.map(async (id) => {
      const channel = `driver:offer_closed:${id}`;
      await this.redis.publish(channel, message);
    });

    await Promise.all(promises);
  }
}
