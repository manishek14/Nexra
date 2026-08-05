import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';

@Controller()
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @MessagePattern('food_get_order_total')
  getOrderTotal(@Payload() payload: CreateOrderDto) {
    return this.ordersService.calculateTotal(payload);
  }

  @MessagePattern('food_create_order')
  createOrder(@Payload() payload: CreateOrderDto) {
    return this.ordersService.create(payload);
  }

  @MessagePattern('food_get_order')
  getOrder(@Payload() payload: { id: number }) {
    return this.ordersService.findOne(payload.id);
  }

  @MessagePattern('food_get_user_orders')
  getUserOrders(@Payload() payload: { userId: number }) {
    return this.ordersService.findByUserId(payload.userId);
  }

  @MessagePattern('food_update_order_status')
  updateOrderStatus(@Payload() payload: UpdateOrderStatusDto) {
    return this.ordersService.updateStatus(payload);
  }
}
