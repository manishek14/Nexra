import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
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
  constructor(private readonly taxiGatewayService: TaxiGatewayService) {}

  /**
   * POST /rides
   * ساخت یک سفر جدید
   */
  @Post()
  @Public()
  async createRide(@Request() req, @Body() dto: CreateTaxiDto) {
    return this.taxiGatewayService.send('ride_create', dto);
  }

  /**
   * GET /rides/user/:userId
   * دریافت همه‌ی سفرهای یک کاربر
   */
  @Get('user/:userId')
  async getUserRides(@Param('userId', ParseIntPipe) userId: number) {
    return this.taxiGatewayService.send('ride_get_user_rides', { userId });
  }

  /**
   * GET /rides/:rideId
   * دریافت یک سفر با شناسه
   */
  @Get(':rideId')
  async getRide(@Param('rideId') rideId: string) {
    return this.taxiGatewayService.send('ride_get_by_id', { rideId });
  }

  /**
   * PATCH /rides/:rideId
   * به‌روزرسانی وضعیت/اطلاعات سفر
   */
  @Patch(':rideId')
  async updateRide(
    @Param('rideId') rideId: string,
    @Body() dto: UpdateTaxiDto,
  ) {
    return this.taxiGatewayService.send('ride_update', { rideId, dto });
  }

  /**
   * PATCH /rides/:rideId/complete
   * تکمیل سفر
   */
  @Patch(':rideId/complete')
  async completeRide(@Param('rideId') rideId: string) {
    return this.taxiGatewayService.send('ride_complete', { rideId });
  }

  /**
   * PATCH /rides/:rideId/cancel
   * لغو سفر با دلیل
   */
  @Patch(':rideId/cancel')
  async cancelRide(
    @Param('rideId') rideId: string,
    @Body() body: { reason: string },
  ) {
    return this.taxiGatewayService.send('ride_cancel', {
      rideId,
      reason: body.reason,
    });
  }
}
