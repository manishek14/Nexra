import { IsIn, IsNumber } from 'class-validator';
import { OrderStatus, ORDER_STATUSES } from '../../common/order-status.type';

export class UpdateOrderStatusDto {
  @IsNumber()
  id: number;

  @IsIn(ORDER_STATUSES, {
    message:
      'status must be one of: PENDING, CONFIRMED, PREPARING, DELIVERED, CANCELLED',
  })
  status: OrderStatus;
}
