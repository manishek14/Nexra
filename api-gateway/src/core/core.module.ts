import { Module } from '@nestjs/common';
import { CoreService } from './core.service';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { CORE_SERVICE } from '../shared/constant/microservices-name';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { UserController } from './controllers/user.controller';
import { AuthController } from './controllers/auth.controller';
import { WalletController } from './controllers/wallet.controller';
import { JwtStrategy } from './strategies/jwt.strategy';
import { JwtAuthGuard } from './guards/jwtAuth.guard';

@Module({
  imports: [
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_ACCESS_TOKEN_SECRET_KEY'),
        signOptions: {
          expiresIn: configService.get<any>(
            'JWT_ACCESS_TOKEN_EXPIRES_IN',
            '15m',
          ),
        },
      }),
    }),
    ClientsModule.registerAsync([
      {
        name: CORE_SERVICE,
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.TCP,
          options: {
            host: configService.get('CORE_SERVICE_HOST') ?? '127.0.0.1',
            port: configService.get('CORE_SERVICE_PORT') || 4000,
          },
        }),
      },
    ]),
  ],
  providers: [CoreService, JwtStrategy, JwtAuthGuard],
  controllers: [UserController, WalletController, AuthController],
  exports: [CoreService, JwtModule, JwtStrategy, JwtAuthGuard],
})
export class CoreModule {}
