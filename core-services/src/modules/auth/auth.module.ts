// ne365- (microservices)\core-services\src\modules\auth\auth.module.ts
import { Module } from '@nestjs/common';
import { User } from '../users/entities/user.entity';
import { RefreshToken } from './entities/refreshToken.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { RedisModule } from '../../config/redis/redis.module';
import { SmsModule } from '../sms/sms.module';
import { UserModule } from '../users/user.module';
import { ConfigModule, ConfigService } from '@nestjs/config';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, RefreshToken]),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_ACCESS_TOKEN_SECRET_KEY'),
        signOptions: {
          expiresIn: configService.get<any>('JWT_ACCESS_TOKEN_EXPIRES_IN', '15m'),
        },
      }),
    }),
    RedisModule,
    SmsModule,
    UserModule,
    ConfigModule
  ],
  providers: [AuthService],
  controllers: [AuthController],
  exports: [AuthService],
})
export class AuthModule {}
