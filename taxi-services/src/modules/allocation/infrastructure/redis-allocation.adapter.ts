import { Injectable } from '@nestjs/common';
import { RedisService } from '../../../config/redis/redis.service';
import { AllocationPort } from '../domain/ports/allocation.port';

@Injectable()
export class RedisAllocationAdapter implements AllocationPort {
  private readonly ALLOCATION_KEY = (rideId: string) => `ride:allocation:${rideId}`;
  private readonly OFFERED_DRIVERS_KEY = (rideId: string) => `ride:offered_drivers:${rideId}`;

  constructor(private readonly redis: RedisService) {}

  async tryAcquireRide(
    rideId: string,
    driverId: string,
    offerExpiresAt: number,
  ): Promise<'WINNER' | 'ALREADY_ALLOCATED'> {
    const client = this.redis.getClient();
    const key = this.ALLOCATION_KEY(rideId);

    const ttlSeconds = 24 * 60 * 60;

    const result = await client.set(key, driverId, 'EX', ttlSeconds, 'NX');

    if (result === 'OK') {
      return 'WINNER';
    }
    return 'ALREADY_ALLOCATED';
  }

  async getWinnerDriverId(rideId: string): Promise<string | null> {
    const client = this.redis.getClient();
    return client.get(this.ALLOCATION_KEY(rideId));
  }

  async releaseAllocation(rideId: string): Promise<void> {
    const client = this.redis.getClient();
    await client.del(this.ALLOCATION_KEY(rideId));
    await client.del(this.OFFERED_DRIVERS_KEY(rideId));
  }

  async recordOfferedDrivers(rideId: string, driverIds: string[], ttlSeconds: number): Promise<void> {
    if (driverIds.length === 0) return;
    const client = this.redis.getClient();
    const key = this.OFFERED_DRIVERS_KEY(rideId);

    const pipeline = client.pipeline();
    pipeline.sadd(key, ...driverIds);
    pipeline.expire(key, ttlSeconds);
    await pipeline.exec();
  }

  async getOfferedDrivers(rideId: string): Promise<string[]> {
    const client = this.redis.getClient();
    return client.smembers(this.OFFERED_DRIVERS_KEY(rideId));
  }
}
