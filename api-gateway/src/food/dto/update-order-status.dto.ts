import { IsEnum, IsNumber } from 'class-validator';

export enum FoodOrderStatus {
  PENDING = 'PENDING',
  CONFIRMED = 'CONFIRMED',
  PREPARING = 'PREPARING',
  DELIVERED = 'DELIVERED',
  CANCELLED = 'CANCELLED',
}

export class UpdateOrderStatusDto {
  @IsEnum(FoodOrderStatus)
  status: FoodOrderStatus;
}
