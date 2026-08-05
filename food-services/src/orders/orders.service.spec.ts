import { OrdersService, OrderTotalPreview } from './orders.service';
import { Repository, In } from 'typeorm';
import { FoodOrder } from '../entities/food-order.entity';
import { MenuItem } from '../entities/menu-item.entity';
import { Restaurant } from '../entities/restaurant.entity';
import { CreateOrderDto } from './dto/create-order.dto';
import { NotFoundException, BadRequestException } from '@nestjs/common';

describe('OrdersService', () => {
  let service: OrdersService;
  let orderRepo: jest.Mocked<Repository<FoodOrder>>;
  let menuItemRepo: jest.Mocked<Repository<MenuItem>>;
  let restaurantRepo: jest.Mocked<Repository<Restaurant>>;

  beforeEach(() => {
    orderRepo = {
      findOne: jest.fn(),
      find: jest.fn(),
      create: jest.fn((e: any) => e as FoodOrder),
      save: jest.fn(async (e: any) => ({ id: 1, ...e }) as FoodOrder),
    } as unknown as jest.Mocked<Repository<FoodOrder>>;

    menuItemRepo = {
      find: jest.fn(),
    } as unknown as jest.Mocked<Repository<MenuItem>>;

    restaurantRepo = {
      findOne: jest.fn(),
    } as unknown as jest.Mocked<Repository<Restaurant>>;

    service = new OrdersService(orderRepo, menuItemRepo, restaurantRepo);
  });

  describe('calculateTotal', () => {
    const dto: CreateOrderDto = {
      userId: 1,
      restaurantId: 10,
      items: [
        { menuItemId: 100, quantity: 2 },
        { menuItemId: 101, quantity: 1 },
      ],
      deliveryAddress: 'Tehran',
    };

    it('calculates total when restaurant and all menu items exist', async () => {
      restaurantRepo.findOne.mockResolvedValue({
        id: 10,
        name: 'Pizza House',
        isActive: true,
      } as Restaurant);

      menuItemRepo.find.mockResolvedValue([
        { id: 100, name: 'Margherita', price: 150000, restaurantId: 10, isAvailable: true } as any,
        { id: 101, name: 'Pepperoni', price: 200000, restaurantId: 10, isAvailable: true } as any,
      ]);

      const result = await service.calculateTotal(dto);

      expect(result.restaurantId).toBe(10);
      expect(result.restaurantName).toBe('Pizza House');
      expect(result.items).toHaveLength(2);
      expect(result.items[0]).toEqual({
        menuItemId: 100,
        name: 'Margherita',
        quantity: 2,
        unitPrice: 150000,
        subtotal: 300000,
      });
      expect(result.items[1]).toEqual({
        menuItemId: 101,
        name: 'Pepperoni',
        quantity: 1,
        unitPrice: 200000,
        subtotal: 200000,
      });
      expect(result.totalPrice).toBe(500000);
    });

    it('throws NotFoundException when restaurant does not exist', async () => {
      restaurantRepo.findOne.mockResolvedValue(null);

      await expect(service.calculateTotal(dto)).rejects.toThrow(NotFoundException);
    });

    it('throws BadRequestException when restaurant is inactive', async () => {
      restaurantRepo.findOne.mockResolvedValue({
        id: 10,
        name: 'Pizza House',
        isActive: false,
      } as Restaurant);

      await expect(service.calculateTotal(dto)).rejects.toThrow(BadRequestException);
    });

    it('throws BadRequestException when some menu items are unavailable', async () => {
      restaurantRepo.findOne.mockResolvedValue({
        id: 10,
        name: 'Pizza House',
        isActive: true,
      } as Restaurant);

      // Only 1 of 2 requested items is found
      menuItemRepo.find.mockResolvedValue([
        { id: 100, name: 'Margherita', price: 150000, restaurantId: 10, isAvailable: true } as any,
      ]);

      await expect(service.calculateTotal(dto)).rejects.toThrow(BadRequestException);
    });

    it('throws BadRequestException when menu items belong to a different restaurant', async () => {
      restaurantRepo.findOne.mockResolvedValue({
        id: 10,
        name: 'Pizza House',
        isActive: true,
      } as Restaurant);

      // The In() clause with restaurantId filter means these would not match
      menuItemRepo.find.mockResolvedValue([]);

      await expect(service.calculateTotal(dto)).rejects.toThrow(BadRequestException);
    });

    it('handles zero quantity items (subtotal = 0)', async () => {
      restaurantRepo.findOne.mockResolvedValue({
        id: 10,
        name: 'Pizza House',
        isActive: true,
      } as Restaurant);

      menuItemRepo.find.mockResolvedValue([
        { id: 100, name: 'Margherita', price: 150000, restaurantId: 10, isAvailable: true } as any,
      ]);

      const result = await service.calculateTotal({
        ...dto,
        items: [{ menuItemId: 100, quantity: 0 }],
      });

      expect(result.items[0].subtotal).toBe(0);
      expect(result.totalPrice).toBe(0);
    });

    it('computes correct total for large quantities', async () => {
      restaurantRepo.findOne.mockResolvedValue({
        id: 10,
        name: 'Pizza House',
        isActive: true,
      } as Restaurant);

      menuItemRepo.find.mockResolvedValue([
        { id: 100, name: 'Margherita', price: 150000, restaurantId: 10, isAvailable: true } as any,
      ]);

      const result = await service.calculateTotal({
        ...dto,
        items: [{ menuItemId: 100, quantity: 100 }],
      });

      expect(result.totalPrice).toBe(15_000_000);
    });
  });

  describe('create', () => {
    it('creates an order with PENDING status after computing total', async () => {
      restaurantRepo.findOne.mockResolvedValue({
        id: 10,
        name: 'Pizza House',
        isActive: true,
      } as Restaurant);

      menuItemRepo.find.mockResolvedValue([
        { id: 100, name: 'Margherita', price: 150000, restaurantId: 10, isAvailable: true } as any,
      ]);

      const result = await service.create({
        userId: 1,
        restaurantId: 10,
        items: [{ menuItemId: 100, quantity: 2 }],
        deliveryAddress: 'Tehran',
      });

      expect(orderRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 1,
          restaurantId: 10,
          status: 'PENDING',
          totalPrice: 300000,
          deliveryAddress: 'Tehran',
        }),
      );
      expect(orderRepo.save).toHaveBeenCalled();
      expect(result.id).toBe(1);
    });

    it('sets notes to null when not provided', async () => {
      restaurantRepo.findOne.mockResolvedValue({
        id: 10,
        name: 'Pizza House',
        isActive: true,
      } as Restaurant);
      menuItemRepo.find.mockResolvedValue([
        { id: 100, name: 'Margherita', price: 150000, restaurantId: 10, isAvailable: true } as any,
      ]);

      await service.create({
        userId: 1,
        restaurantId: 10,
        items: [{ menuItemId: 100, quantity: 1 }],
        deliveryAddress: 'Tehran',
      });

      const created = orderRepo.create.mock.calls[0][0] as FoodOrder;
      expect(created.notes).toBeNull();
    });
  });

  describe('findOne', () => {
    it('returns order with restaurant relation loaded', async () => {
      const order = { id: 1, restaurant: { id: 10 } } as any;
      orderRepo.findOne.mockResolvedValue(order);

      const result = await service.findOne(1);

      expect(orderRepo.findOne).toHaveBeenCalledWith({
        where: { id: 1 },
        relations: ['restaurant'],
      });
      expect(result).toBe(order);
    });

    it('throws NotFoundException when order does not exist', async () => {
      orderRepo.findOne.mockResolvedValue(null);

      await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
    });
  });

  describe('findByUserId', () => {
    it('returns all orders for a user ordered by createdAt DESC', async () => {
      const orders = [{ id: 1 }, { id: 2 }] as any;
      orderRepo.find.mockResolvedValue(orders);

      const result = await service.findByUserId(1);

      expect(orderRepo.find).toHaveBeenCalledWith({
        where: { userId: 1 },
        relations: ['restaurant'],
        order: { createdAt: 'DESC' },
      });
      expect(result).toEqual(orders);
    });
  });

  describe('updateStatus', () => {
    it('updates the order status and persists it', async () => {
      const order = { id: 1, status: 'PENDING' } as any;
      orderRepo.findOne.mockResolvedValue(order);
      orderRepo.save.mockImplementation(async (e) => e);

      const result = await service.updateStatus({ id: 1, status: 'PREPARING' } as any);

      expect(result.status).toBe('PREPARING');
      expect(orderRepo.save).toHaveBeenCalledWith(expect.objectContaining({ status: 'PREPARING' }));
    });
  });
});
