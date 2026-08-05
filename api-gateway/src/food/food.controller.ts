import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { CoreService } from '../core/core.service';
import { CreateMenuItemDto } from './dto/create-menu-item.dto';
import { CreateOrderDto } from './dto/create-order.dto';
import { CreateRestaurantDto } from './dto/create-restaurant.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { FOOD_SERVICE } from '../shared/constant/microservices-name';

interface OrderTotalPreview {
  totalPrice: number;
}

@Controller('food')
export class FoodController {
  constructor(
    @Inject(FOOD_SERVICE)
    private readonly foodClient: ClientProxy,
    private readonly coreService: CoreService,
  ) {}

  @Get('restaurants')
  getRestaurants() {
    return this.foodClient.send({ cmd: 'food_get_restaurants' }, {});
  }

  @Get('restaurants/:id')
  getRestaurant(@Param('id') id: string) {
    return this.foodClient.send({ cmd: 'food_get_restaurant' }, { id: +id });
  }

  @Post('restaurants')
  createRestaurant(@Body() dto: CreateRestaurantDto) {
    return this.foodClient.send({ cmd: 'food_create_restaurant' }, dto);
  }

  @Get('restaurants/:id/menu')
  getMenu(@Param('id') id: string) {
    return this.foodClient.send(
      { cmd: 'food_get_menu' },
      { restaurantId: +id },
    );
  }

  @Post('restaurants/:id/menu')
  createMenuItem(@Param('id') id: string, @Body() dto: CreateMenuItemDto) {
    return this.foodClient.send(
      { cmd: 'food_create_menu_item' },
      { restaurantId: +id, ...dto },
    );
  }

  @Post('orders/preview')
  previewOrder(@Body() dto: CreateOrderDto) {
    return this.foodClient.send({ cmd: 'food_get_order_total' }, dto);
  }

  @Post('orders')
  async createOrder(@Body() dto: CreateOrderDto) {
    const preview = await firstValueFrom(
      this.foodClient.send<OrderTotalPreview>(
        { cmd: 'food_get_order_total' },
        dto,
      ),
    );

    const balance = await this.coreService.send<{ balance?: number } | number>(
      'wallet_get_balance',
      { userId: dto.userId },
    );

    const currentBalance =
      typeof balance === 'object' && balance !== null && 'balance' in balance
        ? Number((balance as { balance: number }).balance)
        : Number(balance ?? 0);

    if (currentBalance < preview.totalPrice) {
      throw new BadRequestException('Insufficient balance');
    }

    try {
      await this.coreService.send('wallet_withdraw', {
        userId: dto.userId,
        amount: preview.totalPrice,
      });
    } catch (err: unknown) {
      const message =
        err && typeof err === 'object' && 'message' in err
          ? String((err as { message: unknown }).message)
          : 'Insufficient balance';
      if (
        typeof message === 'string' &&
        message.toLowerCase().includes('insufficient')
      ) {
        throw new BadRequestException('Insufficient balance');
      }
      throw err;
    }

    return this.foodClient.send({ cmd: 'food_create_order' }, dto);
  }

  @Get('orders/:id')
  getOrder(@Param('id') id: string) {
    return this.foodClient.send({ cmd: 'food_get_order' }, { id: +id });
  }

  @Get('users/:userId/orders')
  getUserOrders(@Param('userId') userId: string) {
    return this.foodClient.send(
      { cmd: 'food_get_user_orders' },
      { userId: +userId },
    );
  }

  @Patch('orders/:id/status')
  updateOrderStatus(
    @Param('id') id: string,
    @Body() dto: UpdateOrderStatusDto,
  ) {
    return this.foodClient.send(
      { cmd: 'food_update_order_status' },
      { id: +id, status: dto.status },
    );
  }
}
