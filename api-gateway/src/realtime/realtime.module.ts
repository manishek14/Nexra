import { Module } from '@nestjs/common';
import { GatewayRedisService } from './gateway-redis.service';
import { DriverGateway } from './driver.gateway';

@Module({
  providers: [GatewayRedisService, DriverGateway],
  exports: [GatewayRedisService, DriverGateway],
})
export class RealtimeModule {}
