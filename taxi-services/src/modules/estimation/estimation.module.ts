import { Module } from '@nestjs/common';
import { EstimationController } from './estimation.controller';
import { EstimateFareUseCase } from './application/estimate-fare.usecase';
import { ROUTING_PORT } from './domain/ports/routing.port';
import { DEMAND_PORT } from './domain/ports/demand.port';
import { NeshanRoutingAdapter } from './infrastructure/neshan-routing.adapter';
import { RedisDemandAdapter } from './infrastructure/redis-demand.adapter';
import { RedisModule } from '../../config/redis/redis.module';

@Module({
  imports: [RedisModule],
  controllers: [EstimationController],
  providers: [
    EstimateFareUseCase,
    { provide: ROUTING_PORT, useClass: NeshanRoutingAdapter },
    { provide: DEMAND_PORT, useClass: RedisDemandAdapter },
  ],
  exports: [EstimateFareUseCase],
})
export class EstimationModule {}
