import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Restaurant } from '../entities/restaurant.entity';
import { MenuItem } from '../entities/menu-item.entity';

/**
 * داده‌های اولیه برای آموزش — اگر دیتابیس خالی باشد،
 * چند رستوران و آیتم منو به صورت خودکار اضافه می‌شود.
 */
@Injectable()
export class SeedService implements OnModuleInit {
  constructor(
    @InjectRepository(Restaurant)
    private readonly restaurantRepo: Repository<Restaurant>,
    @InjectRepository(MenuItem)
    private readonly menuItemRepo: Repository<MenuItem>,
  ) {}

  async onModuleInit() {
    const count = await this.restaurantRepo.count();
    if (count > 0) {
      return;
    }

    const traditional = await this.restaurantRepo.save(
      this.restaurantRepo.create({
        name: 'رستوران سنتی ایران',
        address: 'تهران، خیابان ولیعصر',
        phone: '021-12345678',
        isActive: true,
      }),
    );

    const pizza = await this.restaurantRepo.save(
      this.restaurantRepo.create({
        name: 'پیتزا هات',
        address: 'تهران، میدان ونک',
        phone: '021-87654321',
        isActive: true,
      }),
    );

    const burger = await this.restaurantRepo.save(
      this.restaurantRepo.create({
        name: 'فست‌فود برگر لند',
        address: 'تهران، سعادت‌آباد',
        phone: '021-11223344',
        isActive: true,
      }),
    );

    await this.menuItemRepo.save([
      this.menuItemRepo.create({
        restaurantId: traditional.id,
        name: 'چلوکباب کوبیده',
        description: 'دو سیخ کباب با برنج ایرانی',
        price: 185000,
        isAvailable: true,
      }),
      this.menuItemRepo.create({
        restaurantId: traditional.id,
        name: 'قرمه‌سبزی',
        description: 'با برنج و لیمو',
        price: 120000,
        isAvailable: true,
      }),
      this.menuItemRepo.create({
        restaurantId: traditional.id,
        name: 'دوغ محلی',
        description: 'یک لیتر',
        price: 25000,
        isAvailable: true,
      }),
      this.menuItemRepo.create({
        restaurantId: pizza.id,
        name: 'پیتزا مارگاریتا',
        description: 'پنیر موزارلا و گوجه',
        price: 150000,
        isAvailable: true,
      }),
      this.menuItemRepo.create({
        restaurantId: pizza.id,
        name: 'پیتزا پپرونی',
        description: 'پپرونی تند',
        price: 175000,
        isAvailable: true,
      }),
      this.menuItemRepo.create({
        restaurantId: burger.id,
        name: 'همبرگر ویژه',
        description: 'گوشت، پنیر، سس مخصوص',
        price: 95000,
        isAvailable: true,
      }),
      this.menuItemRepo.create({
        restaurantId: burger.id,
        name: 'سیب‌زمینی سرخ‌کرده',
        description: 'پرسی',
        price: 45000,
        isAvailable: true,
      }),
    ]);

    console.log('Food service seed data created successfully.');
  }
}
