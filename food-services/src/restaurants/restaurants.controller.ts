import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { RestaurantsService } from './restaurants.service';
import { CreateRestaurantDto } from './dto/create-restaurant.dto';
import { CreateMenuItemDto } from './dto/create-menu-item.dto';

@Controller()
export class RestaurantsController {
  constructor(private readonly restaurantsService: RestaurantsService) {}

  @MessagePattern('food_get_restaurants')
  getRestaurants() {
    return this.restaurantsService.findAll();
  }

  @MessagePattern('food_get_restaurant')
  getRestaurant(@Payload() payload: { id: number }) {
    return this.restaurantsService.findOne(payload.id);
  }

  @MessagePattern('food_create_restaurant')
  createRestaurant(@Payload() payload: CreateRestaurantDto) {
    return this.restaurantsService.create(payload);
  }

  @MessagePattern('food_get_menu')
  getMenu(@Payload() payload: { restaurantId: number }) {
    return this.restaurantsService.getMenu(payload.restaurantId);
  }

  @MessagePattern('food_create_menu_item')
  createMenuItem(@Payload() payload: CreateMenuItemDto) {
    return this.restaurantsService.createMenuItem(payload);
  }
}
