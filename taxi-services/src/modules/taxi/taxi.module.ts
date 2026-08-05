import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TaxiController } from './taxi.controller';
import { TaxiService } from './taxi.service';
import { Ride } from './entities/ride.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Ride]),
    ClientsModule.registerAsync([
      {
        name: 'CORE_SERVICE',
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.TCP,
          options: {
            host: configService.get<string>('CORE_SERVICE_HOST', '127.0.0.1'),
            port: Number(configService.get<string>('CORE_SERVICE_PORT', '4000')),
          },
        }),
      },
      {
        name: 'PAYMENT_SERVICE',
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.TCP,
          options: {
            host: configService.get<string>('PAYMENT_SERVICE_HOST', '127.0.0.1'),
            port: Number(configService.get<string>('PAYMENT_SERVICE_PORT', '4003')),
          },
        }),
      },
    ]),
  ],
  controllers: [TaxiController],
  providers: [TaxiService],
  exports: [TaxiService],
})
export class TaxiModule {}
