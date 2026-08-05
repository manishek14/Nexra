import { Module } from '@nestjs/common';
import { EstimationController } from './estimation.controller';
import { EstimationGatewayService } from './estimation.service';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ConfigService } from '@nestjs/config';
import { TAXI_SERVICE } from '@/constant/microservices-name';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: TAXI_SERVICE,
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.TCP,
          options: {
            host: configService.get('TAXI_SERVICE_HOST', '127.0.0.1'),
            port: Number(configService.get('TAXI_SERVICE_PORT', 4001)),
          },
        }),
      },
    ]),
  ],
  controllers: [EstimationController],
  providers: [EstimationGatewayService],
  exports: [EstimationGatewayService],
})
export class EstimationModule {}
