// core-services/src/modules/users/user.controller.ts

import { Controller } from '@nestjs/common';
import { MessagePattern, Payload, RpcException } from '@nestjs/microservices';
import { UserService } from './user.service';
import { CreateUserWithWalletDto } from './dto/create-user-with-wallet.dto';
import { User } from './entities/user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Controller()
export class UserController {
  constructor(private readonly userService: UserService) {}

  @MessagePattern('users_create')
  async createUser(@Payload() dto: CreateUserDto) {
    try {
      return await this.userService.createUser(dto);
    } catch (error: any) {
      throw new RpcException(error.message);
    }
  }

  @MessagePattern('users_get_all')
  async findAll(): Promise<User[]> {
    return this.userService.findAll();
  }

  @MessagePattern('users_create_with_wallet')
  async createUserWithWallet(@Payload() dto: CreateUserWithWalletDto): Promise<User> {
    return this.userService.createUserWithWallet(dto);
  }

  @MessagePattern('users_find_by_id')
  async findOne(@Payload() data: { id: number }): Promise<User> {
    return this.userService.findOne(data.id);
  }

  @MessagePattern('users_find_by_phone')
  async findByPhone(@Payload() data: { phone: string }): Promise<User> {
    return this.userService.findByPhone(data.phone);
  }

  @MessagePattern('users_find_by_email')
  async findByEmail(@Payload() data: { email: string }): Promise<User> {
    return this.userService.findByEmail(data.email);
  }

  @MessagePattern('users_update')
  async update(@Payload() data: { id: number; dto: UpdateUserDto }): Promise<User> {
    return this.userService.update(data.id, data.dto);
  }

  @MessagePattern('users_update_partial')
  async updatePartial(@Payload() data: { id: number; dto: UpdateUserDto }): Promise<User> {
    return this.userService.updatePartial(data.id, data.dto);
  }

  @MessagePattern('users_remove')
  async remove(@Payload() data: { id: number }): Promise<void> {
    return this.userService.remove(data.id);
  }
}