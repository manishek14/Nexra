import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { CoreModule } from './core/core.module';
import { TaxiModule } from './taxi/taxi.module';
import { APP_GUARD } from '@nestjs/core';
import { JwtAuthGuard } from './core/guards/jwtAuth.guard';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal : true
    }),
    CoreModule,
    TaxiModule
  ],

  providers: [
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard, 
    },
  ],
})
export class AppModule {}
