import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { CoreModule } from '../core/core.module';
import { FoodController } from './food.controller';
import { FOOD_SERVICE } from '../shared/constant/microservices-name';

@Module({
  imports: [
    ConfigModule,
    CoreModule,
    ClientsModule.registerAsync([
      {
        name: FOOD_SERVICE,
        inject: [ConfigService],
        useFactory: (config: ConfigService) => ({
          transport: Transport.TCP,
          options: {
            host: config.get<string>('FOOD_SERVICE_HOST') ?? '127.0.0.1',
            port: config.get<number>('FOOD_SERVICE_PORT') ?? 4002,
          },
        }),
      },
    ]),
  ],
  controllers: [FoodController],
})
export class FoodModule {}
