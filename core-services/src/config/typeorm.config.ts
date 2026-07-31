import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModuleAsyncOptions } from '@nestjs/typeorm';

export const typeOrmConfig: TypeOrmModuleAsyncOptions = {
  imports: [ConfigModule],
  inject: [ConfigService],
  useFactory: (configService: ConfigService) => ({
    type: 'postgres',
    host: configService.get<string>('CORE_DB_HOST', 'localhost'),
    port: configService.get<number>('CORE_DB_PORT', 5432),
    username: configService.get<string>('CORE_DB_USER', 'postgres'),
    password: configService.get<string>('CORE_DB_PASSWORD', '4083'), 
    database: configService.get<string>('CORE_DB_NAME', 'core_service'),
    autoLoadEntities: true,
    synchronize: true,
  }),
};