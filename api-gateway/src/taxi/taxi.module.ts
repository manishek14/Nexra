import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { TAXI_SERVICE } from '../shared/constant/microservices-name';
import { ConfigService } from '@nestjs/config';
import { TaxiController } from './taxi.controller';
import { TaxiGatewayService } from './taxi.service';
import { CoreModule } from '../core/core.module';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: TAXI_SERVICE,
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.TCP,
          options: {
            host: configService.get('TAXI_SERVICE_HOST') ?? '127.0.0.1',
            port: Number(configService.get('TAXI_SERVICE_PORT')) || 4001,
          },
        }),
      },
    ]),
    CoreModule, // برای JwtAuthGuard و استراتژی JWT
  ],
  providers: [TaxiGatewayService],
  controllers: [TaxiController],
  exports: [TaxiGatewayService],
})
export class TaxiModule {}
