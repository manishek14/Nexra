import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { CoreModule } from '../core/core.module';
import { InstallmentController } from './installment.controller';
import { INSTALLMENT_SERVICE } from '../shared/constant/microservices-name';

@Module({
  imports: [
    ConfigModule,
    CoreModule,
    ClientsModule.registerAsync([
      {
        name: INSTALLMENT_SERVICE,
        inject: [ConfigService],
        useFactory: (config: ConfigService) => ({
          transport: Transport.TCP,
          options: {
            host:
              config.get<string>('INSTALLMENT_SERVICE_HOST') ?? '127.0.0.1',
            port:
              config.get<number>('INSTALLMENT_SERVICE_PORT') ?? 4004,
          },
        }),
      },
    ]),
  ],
  controllers: [InstallmentController],
})
export class InstallmentModule {}
