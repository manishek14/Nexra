import { Injectable, OnModuleDestroy, Logger } from '@nestjs/common';
import Redis from 'ioredis';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class GatewayRedisService implements OnModuleDestroy {
  private readonly logger = new Logger(GatewayRedisService.name);
  private readonly subscriber: Redis;
  private readonly publisher: Redis;

  constructor(private readonly config: ConfigService) {
    const url = this.config.get<string>('REDIS_URL', 'redis://localhost:6379');
    this.subscriber = new Redis(url);
    this.publisher = new Redis(url);

    this.subscriber.on('connect', () => {
      this.logger.log('Gateway Redis subscriber connected');
    });
    this.subscriber.on('error', (err) => {
      this.logger.error(`Redis subscriber error: ${err.message}`);
    });
  }

  onModuleDestroy() {
    this.subscriber?.quit();
    this.publisher?.quit();
  }

  getSubscriber(): Redis {
    return this.subscriber;
  }

  getPublisher(): Redis {
    return this.publisher;
  }
}
