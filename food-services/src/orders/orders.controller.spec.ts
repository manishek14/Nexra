import { Test, TestingModule } from '@nestjs/testing';
import { INestMicroservice } from '@nestjs/common';
import { ClientsModule, Transport, ClientProxy } from '@nestjs/microservices';
import { lastValueFrom } from 'rxjs';
import { RestaurantsController } from './restaurants.controller';
import { RestaurantsService } from './restaurants.service';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Restaurant } from '../entities/restaurant.entity';
import { MenuItem } from '../entities/menu-item.entity';
import { FoodOrder } from '../entities/food-order.entity';

describe('Food Service (TCP message patterns)', () => {
  let app: INestMicroservice;
  let client: ClientProxy;
  let restaurantsService: jest.Mocked<RestaurantsService>;
  let ordersService: jest.Mocked<OrdersService>;

  beforeAll(async () => {
    restaurantsService = {
      findAll: jest.fn().mockResolvedValue([
        { id: 1, name: 'Pizza House', isActive: true },
        { id: 2, name: 'Burger King', isActive: true },
      ]),
      findOne: jest.fn().mockResolvedValue({ id: 1, name: 'Pizza House', isActive: true }),
      create: jest.fn().mockResolvedValue({ id: 10, name: 'New Restaurant', isActive: true }),
      getMenu: jest.fn().mockResolvedValue([
        { id: 100, name: 'Margherita', price: 150000, isAvailable: true },
      ]),
      createMenuItem: jest.fn().mockResolvedValue({ id: 101, name: 'Pepperoni', price: 200000 }),
    } as unknown as jest.Mocked<RestaurantsService>;

    ordersService = {
      calculateTotal: jest.fn().mockResolvedValue({
        restaurantId: 1,
        restaurantName: 'Pizza House',
        items: [{ menuItemId: 100, name: 'Margherita', quantity: 2, unitPrice: 150000, subtotal: 300000 }],
        totalPrice: 300000,
      }),
      create: jest.fn().mockResolvedValue({
        id: 1,
        userId: 1,
        restaurantId: 1,
        totalPrice: 300000,
        status: 'PENDING',
      }),
      findOne: jest.fn().mockResolvedValue({ id: 1, status: 'PENDING' }),
      findByUserId: jest.fn().mockResolvedValue([{ id: 1 }, { id: 2 }]),
      updateStatus: jest.fn().mockResolvedValue({ id: 1, status: 'PREPARING' }),
    } as unknown as jest.Mocked<OrdersService>;

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ClientsModule.register([{ name: 'FOOD_TEST_CLIENT', transport: Transport.TCP }]),
      ],
      providers: [
        { provide: RestaurantsService, useValue: restaurantsService },
        { provide: OrdersService, useValue: ordersService },
        { provide: getRepositoryToken(Restaurant), useValue: {} },
        { provide: getRepositoryToken(MenuItem), useValue: {} },
        { provide: getRepositoryToken(FoodOrder), useValue: {} },
      ],
      controllers: [RestaurantsController, OrdersController],
    }).compile();

    app = moduleFixture.createNestMicroservice({ transport: Transport.TCP });
    await app.listen();
    client = app.get('FOOD_TEST_CLIENT');
    await app.connectTransportListener(client as any);
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Restaurants patterns', () => {
    it('handles food_get_restaurants pattern', async () => {
      const result = await lastValueFrom(client.send('food_get_restaurants', {}));

      expect(restaurantsService.findAll).toHaveBeenCalled();
      expect(result).toHaveLength(2);
    });

    it('handles food_get_restaurant pattern', async () => {
      const result = await lastValueFrom(
        client.send('food_get_restaurant', { id: 1 }),
      );

      expect(restaurantsService.findOne).toHaveBeenCalledWith(1);
      expect(result.id).toBe(1);
    });

    it('handles food_create_restaurant pattern', async () => {
      const dto = { name: 'New Restaurant', isActive: true };
      const result = await lastValueFrom(
        client.send('food_create_restaurant', dto),
      );

      expect(restaurantsService.create).toHaveBeenCalledWith(dto);
      expect(result.id).toBe(10);
    });

    it('handles food_get_menu pattern', async () => {
      const result = await lastValueFrom(
        client.send('food_get_menu', { restaurantId: 1 }),
      );

      expect(restaurantsService.getMenu).toHaveBeenCalledWith(1);
      expect(result).toHaveLength(1);
      expect(result[0].name).toBe('Margherita');
    });

    it('handles food_create_menu_item pattern', async () => {
      const dto = { restaurantId: 1, name: 'Pepperoni', price: 200000 };
      const result = await lastValueFrom(
        client.send('food_create_menu_item', dto),
      );

      expect(restaurantsService.createMenuItem).toHaveBeenCalledWith(dto);
      expect(result.id).toBe(101);
    });
  });

  describe('Orders patterns', () => {
    it('handles food_get_order_total pattern', async () => {
      const dto = {
        userId: 1,
        restaurantId: 1,
        items: [{ menuItemId: 100, quantity: 2 }],
      };
      const result = await lastValueFrom(
        client.send('food_get_order_total', dto),
      );

      expect(ordersService.calculateTotal).toHaveBeenCalledWith(dto);
      expect(result.totalPrice).toBe(300000);
    });

    it('handles food_create_order pattern', async () => {
      const dto = {
        userId: 1,
        restaurantId: 1,
        items: [{ menuItemId: 100, quantity: 2 }],
        deliveryAddress: 'Tehran',
      };
      const result = await lastValueFrom(
        client.send('food_create_order', dto),
      );

      expect(ordersService.create).toHaveBeenCalledWith(dto);
      expect(result.status).toBe('PENDING');
    });

    it('handles food_get_order pattern', async () => {
      const result = await lastValueFrom(
        client.send('food_get_order', { id: 1 }),
      );

      expect(ordersService.findOne).toHaveBeenCalledWith(1);
      expect(result.id).toBe(1);
    });

    it('handles food_get_user_orders pattern', async () => {
      const result = await lastValueFrom(
        client.send('food_get_user_orders', { userId: 1 }),
      );

      expect(ordersService.findByUserId).toHaveBeenCalledWith(1);
      expect(result).toHaveLength(2);
    });

    it('handles food_update_order_status pattern', async () => {
      const dto = { id: 1, status: 'PREPARING' };
      const result = await lastValueFrom(
        client.send('food_update_order_status', dto),
      );

      expect(ordersService.updateStatus).toHaveBeenCalledWith(dto);
      expect(result.status).toBe('PREPARING');
    });
  });
});
