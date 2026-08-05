// api-gateway/src/driver/driver.controller.ts
import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Request,
  UseGuards,
  ValidationPipe,
} from '@nestjs/common';
import { DriverGatewayService } from './driver.service';
import {
  FindNearbyDriversDto,
  RegisterDriverDto,
  UpdateLocationDto,
} from './dto/driver.dto';
import { JwtAuthGuard } from '../core/guards/jwtAuth.guard';
import { Public } from '../core/decorators/IsPublic.decorator';

@Controller('drivers')
export class DriverController {
  constructor(private readonly driverService: DriverGatewayService) {}

  @Post('register')
  @UseGuards(JwtAuthGuard)
  async register(@Request() req: any, @Body() dto: RegisterDriverDto) {
    dto.userId = req.user.id;
    return this.driverService.register(dto);
  }

  @Patch(':driverId/location')
  @UseGuards(JwtAuthGuard)
  async updateLocation(
    @Param('driverId', ParseIntPipe) driverId: number,
    @Request() req: any,
    @Body() dto: UpdateLocationDto,
  ) {
    return this.driverService.updateLocation(
      driverId,
      req.user.id,
      dto.lat,
      dto.lng,
    );
  }

  @Patch(':driverId/offline')
  @UseGuards(JwtAuthGuard)
  async setOffline(@Param('driverId', ParseIntPipe) driverId: number) {
    return this.driverService.setOffline(driverId);
  }

  @Get('nearby')
  @Public()
  async findNearby(
    @Query(new ValidationPipe({ transform: true, whitelist: true })) query: FindNearbyDriversDto,
  ) {
    const result = await this.driverService.findNearby(
      query.lat,
      query.lng,
      query.radiusKm,
      query.limit ?? 10,
    );
    
    return result;
  }
}