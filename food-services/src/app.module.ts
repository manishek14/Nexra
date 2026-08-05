import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { SeedModule } from './seed/seed.module';
import { RestaurantsModule } from './restaurants/restaurants.module';
import { OrdersModule } from './orders/orders.module';

@Module({
  imports: [ 
    ConfigModule.forRoot({ isGlobal: true }),
    SeedModule, 
    OrdersModule, 
    RestaurantsModule
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
