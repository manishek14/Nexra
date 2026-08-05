import { Injectable } from '@nestjs/common';
import { RedisService } from '../../../config/redis/redis.service';
import { DEMAND_PORT, DemandPort, DemandSnapshot } from '../domain/ports/demand.port';

@Injectable()
export class RedisDemandAdapter implements DemandPort {
  private readonly ACTIVE_REQUEST_KEY_PREFIX = 'demand:active_requests';

  constructor(private readonly redis: RedisService) {}

  async getDemand(lat: number, lng: number, radiusKm: number): Promise<DemandSnapshot> {
    const nearbyDrivers = await this.redis.findNearbyDrivers(lng, lat, radiusKm, 100);
    const onlineDrivers = nearbyDrivers.length;

    const geoCell = this.geoCell(lat, lng, radiusKm);
    const key = `${this.ACTIVE_REQUEST_KEY_PREFIX}:${geoCell}`;
    const raw = await this.redis.get(key);
    const activeRequests = raw ? parseInt(raw, 10) : 0;

    return { activeRequests, onlineDrivers };
  }

  async recordActiveRequest(lat: number, lng: number, radiusKm = 5): Promise<void> {
    const geoCell = this.geoCell(lat, lng, radiusKm);
    const key = `${this.ACTIVE_REQUEST_KEY_PREFIX}:${geoCell}`;
    const client = this.redis.getClient();
    const pipeline = client.pipeline();
    pipeline.incr(key);
    pipeline.expire(key, 300, 'NX'); 
    await pipeline.exec();
  }

  private geoCell(lat: number, lng: number, radiusKm: number): string {
    const cellLat = Math.floor(lat / (radiusKm / 111));
    const cellLng = Math.floor(lng / (radiusKm / (111 * Math.cos((lat * Math.PI) / 180))));
    return `${cellLat}:${cellLng}`;
  }
}
