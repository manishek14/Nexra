import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { RedisService } from '../../../config/redis/redis.service';
import { DriverLocationPort, NearbyDriver } from '../domain/ports/driver-location.port';

@Injectable()
export class RedisDriverLocationAdapter implements DriverLocationPort, OnModuleInit, OnModuleDestroy {
  private readonly GEO_KEY = 'drivers:online';
  private readonly USER_ID_HASH_KEY = 'drivers:user_ids';

  constructor(private readonly redis: RedisService) {}

  onModuleInit() {}

  onModuleDestroy() {}

  async updateLocation(driverId: string, userId: number, lat: number, lng: number): Promise<void> {
    await this.redis.updateDriverLocation(driverId, lng, lat);

    const client = this.redis.getClient();
    await client.hset(this.USER_ID_HASH_KEY, driverId, userId);

    await client.geopos(this.GEO_KEY, driverId);
  }

  async removeDriver(driverId: string): Promise<void> {
    await this.redis.removeDriver(driverId);
    const client = this.redis.getClient();
    await client.hdel(this.USER_ID_HASH_KEY, driverId);
  }

  async findNearby(lat: number, lng: number, radiusKm: number, limit = 10): Promise<NearbyDriver[]> {
    const rawResults = await this.redis.findNearbyDrivers(lng, lat, radiusKm, limit);

    if (rawResults.length === 0) return [];
    

    const client = this.redis.getClient();
    const driverIds = rawResults.map((r) => r.driverId);
    
    const userIds = await client.hmget(this.USER_ID_HASH_KEY, ...driverIds);

    const results = rawResults.map((r, i) => ({
      driverId: r.driverId,
      userId: parseInt(userIds[i] ?? '0', 10),
      distanceKm: r.distanceKm,
      lat: r.lat,
      lng: r.lng,
    }));

    return results;
  }

  async getLocation(driverId: string): Promise<{ lat: number; lng: number } | null> {
    const client = this.redis.getClient();
    const result = await client.geopos(this.GEO_KEY, driverId);
    if (!result || !result[0]) return null;

    const pos = result[0] as [string, string];
    return {
      lng: parseFloat(pos[0]),
      lat: parseFloat(pos[1]),
    };
  }
}