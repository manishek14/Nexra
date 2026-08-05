import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { OrderLineItem } from '../common/order-line-item.type';
import { FoodOrder } from '../entities/food-order.entity';
import { MenuItem } from '../entities/menu-item.entity';
import { Restaurant } from '../entities/restaurant.entity';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';

export interface OrderTotalPreview {
  restaurantId: number;
  restaurantName: string;
  items: OrderLineItem[];
  totalPrice: number;
}

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(FoodOrder)
    private readonly orderRepo: Repository<FoodOrder>,
    @InjectRepository(MenuItem)
    private readonly menuItemRepo: Repository<MenuItem>,
    @InjectRepository(Restaurant)
    private readonly restaurantRepo: Repository<Restaurant>,
  ) {}

  async calculateTotal(dto: CreateOrderDto): Promise<OrderTotalPreview> {
    const restaurant = await this.restaurantRepo.findOne({
      where: { id: dto.restaurantId },
    });
    if (!restaurant) {
      throw new NotFoundException(
        `Restaurant with id ${dto.restaurantId} not found`,
      );
    }
    if (!restaurant.isActive) {
      throw new BadRequestException('Restaurant is not accepting orders');
    }

    const menuItemIds = dto.items.map((item) => item.menuItemId);
    const menuItems = await this.menuItemRepo.find({
      where: {
        id: In(menuItemIds),
        restaurantId: dto.restaurantId,
        isAvailable: true,
      },
    });

    if (menuItems.length !== menuItemIds.length) {
      throw new BadRequestException(
        'Some menu items are invalid or unavailable',
      );
    }

    const menuMap = new Map(menuItems.map((item) => [item.id, item]));
    const lineItems: OrderLineItem[] = dto.items.map((input) => {
      const menuItem = menuMap.get(input.menuItemId)!;
      const unitPrice = Number(menuItem.price);
      return {
        menuItemId: menuItem.id,
        name: menuItem.name,
        quantity: input.quantity,
        unitPrice,
        subtotal: unitPrice * input.quantity,
      };
    });

    const totalPrice = lineItems.reduce((sum, item) => sum + item.subtotal, 0);

    return {
      restaurantId: restaurant.id,
      restaurantName: restaurant.name,
      items: lineItems,
      totalPrice,
    };
  }

  async create(dto: CreateOrderDto): Promise<FoodOrder> {
    const preview = await this.calculateTotal(dto);

    const order = this.orderRepo.create({
      userId: dto.userId,
      restaurantId: preview.restaurantId,
      items: preview.items,
      totalPrice: preview.totalPrice,
      status: 'PENDING',
      deliveryAddress: dto.deliveryAddress,
      notes: dto.notes ?? null,
    });

    return this.orderRepo.save(order);
  }

  async findOne(id: number): Promise<FoodOrder> {
    const order = await this.orderRepo.findOne({
      where: { id },
      relations: ['restaurant'],
    });
    if (!order) {
      throw new NotFoundException(`Order with id ${id} not found`);
    }
    return order;
  }

  async findByUserId(userId: number): Promise<FoodOrder[]> {
    return this.orderRepo.find({
      where: { userId },
      relations: ['restaurant'],
      order: { createdAt: 'DESC' },
    });
  }

  async updateStatus(dto: UpdateOrderStatusDto): Promise<FoodOrder> {
    const order = await this.findOne(dto.id);
    order.status = dto.status;
    return this.orderRepo.save(order);
  }
}
