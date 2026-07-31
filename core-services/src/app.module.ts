// ne365- (microservices)\core-services\src\app.module.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { typeOrmConfig } from './config/typeorm.config';
import { ConfigModule } from '@nestjs/config';
import { UserModule } from './modules/users/user.module';
import { WalletModule } from './modules/wallet/wallet.module';
import { AuthModule } from './modules/auth/auth.module';
import { SmsModule } from './modules/sms/sms.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal : true
    }),

    TypeOrmModule.forRootAsync(typeOrmConfig),
    
    UserModule,
    WalletModule,
    AuthModule,
    SmsModule
  ],
})

export class AppModule {}