import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Restaurant } from '../entities/restaurant.entity';
import { MenuItem } from '../entities/menu-item.entity';
import { CreateRestaurantDto } from './dto/create-restaurant.dto';
import { CreateMenuItemDto } from './dto/create-menu-item.dto';

@Injectable()
export class RestaurantsService {
  constructor(
    @InjectRepository(Restaurant)
    private readonly restaurantRepo: Repository<Restaurant>,
    @InjectRepository(MenuItem)
    private readonly menuItemRepo: Repository<MenuItem>,
  ) {}

  async findAll(): Promise<Restaurant[]> {
    return this.restaurantRepo.find({
      where: { isActive: true },
      order: { name: 'ASC' },
    });
  }

  async findOne(id: number): Promise<Restaurant> {
    const restaurant = await this.restaurantRepo.findOne({ where: { id } });
    if (!restaurant) {
      throw new NotFoundException(`Restaurant with id ${id} not found`);
    }
    return restaurant;
  }

  async create(dto: CreateRestaurantDto): Promise<Restaurant> {
    const restaurant = this.restaurantRepo.create({
      name: dto.name,
      address: dto.address,
      phone: dto.phone ?? null,
      isActive: true,
    });
    return this.restaurantRepo.save(restaurant);
  }

  async getMenu(restaurantId: number): Promise<MenuItem[]> {
    await this.findOne(restaurantId);
    return this.menuItemRepo.find({
      where: { restaurantId, isAvailable: true },
      order: { name: 'ASC' },
    });
  }

  async createMenuItem(dto: CreateMenuItemDto): Promise<MenuItem> {
    await this.findOne(dto.restaurantId);
    const item = this.menuItemRepo.create({
      restaurantId: dto.restaurantId,
      name: dto.name,
      description: dto.description ?? null,
      price: dto.price,
      isAvailable: true,
    });
    return this.menuItemRepo.save(item);
  }
}
