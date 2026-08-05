import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';
import { TaxiGatewayService } from './taxi.service';
import { CreateTaxiDto } from './dto/create-taxi.dto';
import { UpdateTaxiDto } from './dto/update-ride.dto';
import { JwtAuthGuard } from '../core/guards/jwtAuth.guard';
import { Public } from '@/core/decorators/IsPublic.decorator';

@Controller('rides')
@UseGuards(JwtAuthGuard)
export class TaxiController {
  constructor(private readonly taxiService: TaxiGatewayService) {}

  @Post()
  @Public()
  async createRide(@Body() dto: CreateTaxiDto) {
    return this.taxiService.send('ride_create', dto);
  }

  @Get('user/:userId')
  async getUserRides(@Param('userId') userId: number) {
    return this.taxiService.send('ride_get_user_rides', { userId });
  }

  @Get(':rideId')
  async getRide(@Param('rideId') rideId: string) {
    return this.taxiService.send('ride_get_by_id', { rideId });
  }

  @Patch(':rideId')
  async updateRide(
    @Param('rideId') rideId: string,
    @Body() dto: UpdateTaxiDto,
  ) {
    return this.taxiService.send('ride_update', { rideId, dto });
  }

  @Patch(':rideId/complete')
  async completeRide(@Param('rideId') rideId: string) {
    return this.taxiService.send('ride_complete', { rideId });
  }

  @Patch(':rideId/cancel')
  async cancelRide(
    @Param('rideId') rideId: string,
    @Body() body: { reason: string },
  ) {
    return this.taxiService.send('ride_cancel', { rideId, reason: body.reason });
  }
}