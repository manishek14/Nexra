import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import Redis from 'ioredis';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private client: Redis;
  private subscriber: Redis;

  constructor(private readonly config: ConfigService) {}

  onModuleInit() {
    const url = this.config.get<string>('REDIS_URL', 'redis://localhost:6379');

    this.client = new Redis(url);
    this.subscriber = new Redis(url);

    this.client.on('connect', () => {
      console.log('Redis client connected.');
    });
    this.client.on('error', (err) => {
      console.error(`Redis error: ${err.message}`);
    });
  }

  onModuleDestroy() {
    this.client?.quit();
    this.subscriber?.quit();
  }

  getClient(): Redis {
    return this.client;
  }

  getSubscriber(): Redis {
    return this.subscriber;
  }

  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    if (ttlSeconds) {
      await this.client.set(key, value, 'EX', ttlSeconds);
    } else {
      await this.client.set(key, value);
    }
  }

  async get(key: string): Promise<string | null> {
    return this.client.get(key);
  }

  async del(key: string): Promise<void> {
    await this.client.del(key);
  }

  async updateDriverLocation(driverId: string, lng: number, lat: number): Promise<void> {
    await this.client.geoadd('drivers:online', lng, lat, driverId);
  }

  async removeDriver(driverId: string): Promise<void> {
    await this.client.zrem('drivers:online', driverId);
  }

  async findNearbyDrivers(
    lng: number,
    lat: number,
    radiusKm: number,
    limit = 10,
  ): Promise<{ driverId: string; distanceKm: number; lat: number; lng: number }[]> {
    const results = await this.client.georadius(
      'drivers:online',
      lng,
      lat,
      radiusKm,
      'km',
      'WITHCOORD',
      'WITHDIST',
      'COUNT',
      limit,
      'ASC',
    );

    return (results as any[]).map((row) => ({
      driverId: String(row[0]),
      distanceKm: parseFloat(row[1]),
      lng: parseFloat(row[2][0]),
      lat: parseFloat(row[2][1]),
    }));
  }

  async publish(channel: string, message: any): Promise<void> {
    await this.client.publish(channel, typeof message === 'string' ? message : JSON.stringify(message));
  }

  subscribe(channel: string, callback: (message: string) => void): () => void {
    const handler = (_channel: string, message: string) => {
      if (_channel === channel) callback(message);
    };

    this.subscriber.subscribe(channel);
    this.subscriber.on('message', handler);

    return () => {
      this.subscriber.unsubscribe(channel);
      this.subscriber.removeListener('message', handler);
    };
  }

  async incrWithTtl(key: string, ttlSeconds: number): Promise<number> {
    const pipeline = this.client.pipeline();
    pipeline.incr(key);
    pipeline.expire(key, ttlSeconds, 'NX'); 
    const results = await pipeline.exec();
    return (results![0][1] as number) ?? 0;
  }
}
