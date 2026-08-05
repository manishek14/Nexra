import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import {
  RegisterDriverUseCase,
  UpdateDriverLocationUseCase,
  SetDriverOfflineUseCase,
  FindNearbyDriversUseCase,
} from './application/driver.usecases';
import {
  RegisterDriverDto,
  UpdateLocationDto,
  FindNearbyDriversDto,
} from './dto/driver.dto';

@Controller()
export class DriverController {
  constructor(
    private readonly registerUseCase: RegisterDriverUseCase,
    private readonly updateLocationUseCase: UpdateDriverLocationUseCase,
    private readonly setOfflineUseCase: SetDriverOfflineUseCase,
    private readonly findNearbyUseCase: FindNearbyDriversUseCase,
  ) {}

  @MessagePattern('driver_register')
  async register(@Payload() dto: RegisterDriverDto) {
    return this.registerUseCase.execute(dto);
  }

  @MessagePattern('driver_update_location')
  async updateLocation(@Payload() dto: UpdateLocationDto & { driverId: number; userId: number }) {
    await this.updateLocationUseCase.execute({
      driverId: dto.driverId,
      userId: dto.userId,
      lat: dto.lat,
      lng: dto.lng,
    });
    return { success: true };
  }

  @MessagePattern('driver_set_offline')
  async setOffline(@Payload() data: { driverId: number }) {
    await this.setOfflineUseCase.execute(data.driverId);
    return { success: true };
  }

  @MessagePattern('driver_find_nearby')
  async findNearby(@Payload() dto: FindNearbyDriversDto) {
    return this.findNearbyUseCase.execute(dto.lat, dto.lng, dto.radiusKm, dto.limit ?? 10);
  }
}
