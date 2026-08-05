import { Module } from '@nestjs/common';
import { DriverController } from './driver.controller';
import { DriverGatewayService } from './driver.service';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ConfigService } from '@nestjs/config';
import { TAXI_SERVICE } from '../shared/constant/microservices-name';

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
  ],
  controllers: [DriverController],
  providers: [DriverGatewayService],
  exports: [DriverGatewayService],
})
export class DriverGatewayModule {}
