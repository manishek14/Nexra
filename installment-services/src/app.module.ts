import { Module } from "@nestjs/common";
import { InstallmentsModule } from "./installments/installments.module";
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { typeOrmConfig } from "./config/typeorm.config";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync(typeOrmConfig),
    InstallmentsModule,
  ]
})
export class AppModule {}
