import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TaxiModule } from './modules/taxi/taxi.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { typeOrmConfig } from './config/typeorm.config';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRootAsync(typeOrmConfig),
    TaxiModule
  ],
})
export class AppModule {}
