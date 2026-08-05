import {
  Injectable,
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';
import { Wallet } from '../wallet/entities/wallet.entity';
import { CreateUserWithWalletDto } from './dto/create-user-with-wallet.dto';
import { RpcException } from '@nestjs/microservices';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Wallet)
    private walletRepository: Repository<Wallet>,
  ) {}

  async createUser(dto: CreateUserDto) {
    await this.checkUserExistence(dto.phone, dto.email);

    const user = this.userRepository.create({
      phone: dto.phone,
      email: dto.email || null,
      password: dto.password || null,
      fullName: dto.fullName || null,
      avatar: dto.avatar || null,
    });

    try {
      return await this.userRepository.save(user);
    } catch (error) {
      throw new RpcException(new InternalServerErrorException('خطا در ایجاد کاربر'));
    }
  }

  async createUserWithWallet(dto: CreateUserWithWalletDto): Promise<User> {
    await this.checkUserExistence(dto.phone, dto.email);

    const user = this.userRepository.create({
      phone: dto.phone,
      email: dto.email || null,
      password: dto.password || null,
      fullName: dto.fullName || null,
      avatar: dto.avatar || null,
    });

    const wallet = this.walletRepository.create({
      balance: dto.initialBalance || 0,
      isActive: dto.walletIsActive ?? true,
    });

    user.wallet = wallet;

    try {
      return await this.userRepository.save(user);
    } catch (error) {
      console.error('Error saving user with wallet:', error);
      throw new RpcException(new InternalServerErrorException('خطا در ایجاد کاربر با کیف پول'));
    }
  }

  private async checkUserExistence(phone: string, email?: string) {
    if (phone) {
      const existingUser = await this.userRepository.findOne({
        where: { phone },
      });
      if (existingUser) {
        throw new RpcException(new ConflictException('کاربر با این شماره تلفن قبلاً ثبت نام کرده است'));
      }
    }

    if (email) {
      const existingUser = await this.userRepository.findOne({
        where: { email },
      });
      if (existingUser) {
        throw new RpcException(new ConflictException('کاربر با این ایمیل قبلاً ثبت نام کرده است'));
      }
    }
  }

  async findOne(id: number): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { id },
      relations: ['wallet'],
    });

    if (!user) {
      throw new RpcException(new NotFoundException(`کاربر با شناسه ${id} پیدا نشد`));
    }

    return user;
  }

  async findByPhone(phone: string): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { phone },
      relations: ['wallet'],
    });

    if (!user) {
      throw new RpcException(new NotFoundException(`کاربر با شماره تلفن ${phone} پیدا نشد`));
    }

    return user;
  }

  async findByEmail(email: string): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { email },
      relations: ['wallet'],
    });

    if (!user) {
      throw new RpcException(new NotFoundException(`کاربر با ایمیل ${email} پیدا نشد`));
    }

    return user;
  }

  async findAll(): Promise<User[]> {
    return this.userRepository.find({
      relations: ['wallet'],
    });
  }

   async update(id: number, dto: UpdateUserDto): Promise<User> {
    const user = await this.findOne(id);

    if (dto.phone && dto.phone !== user.phone) {
      const existingUser = await this.userRepository.findOne({
        where: { phone: dto.phone },
      });
      if (existingUser) {
        throw new RpcException(
          new ConflictException('کاربر با این شماره تلفن قبلاً ثبت نام کرده است'),
        );
      }
    }

    if (dto.email && dto.email !== user.email) {
      const existingUser = await this.userRepository.findOne({
        where: { email: dto.email },
      });
      if (existingUser) {
        throw new RpcException(
          new ConflictException('کاربر با این ایمیل قبلاً ثبت نام کرده است'),
        );
      }
    }

    if (dto.password) {
      const saltRounds = 10;
      dto.password = await bcrypt.hash(dto.password, saltRounds);
    }

    try {
      await this.userRepository.update(id, {
        phone: dto.phone,
        email: dto.email,
        password: dto.password,
        fullName: dto.fullName,
        avatar: dto.avatar,
        isPhoneVerified: dto.isPhoneVerified,
        isBanned: dto.isBanned,
        role: dto.role,
      });

      return this.findOne(id);
    } catch (error) {
      console.error('Error updating user:', error);
      throw new RpcException(
        new InternalServerErrorException('خطا در به‌روزرسانی کاربر'),
      );
    }
  }

  async updatePartial(id: number, dto: UpdateUserDto): Promise<User> {
    const updateData: Partial<User> = {};

    if (dto.phone !== undefined) updateData.phone = dto.phone;
    if (dto.email !== undefined) updateData.email = dto.email;
    if (dto.password !== undefined) {
      const saltRounds = 10;
      updateData.password = await bcrypt.hash(dto.password, saltRounds);
    }
    if (dto.fullName !== undefined) updateData.fullName = dto.fullName;
    if (dto.avatar !== undefined) updateData.avatar = dto.avatar;
    if (dto.isPhoneVerified !== undefined) updateData.isPhoneVerified = dto.isPhoneVerified;
    if (dto.isBanned !== undefined) updateData.isBanned = dto.isBanned;
    if (dto.role !== undefined) updateData.role = dto.role;

    return this.update(id, updateData as UpdateUserDto);
  }

  async remove(id: number): Promise<void> {
    const user = await this.findOne(id);
    await this.userRepository.remove(user);
  }
}
