// api-gateway/src/allocation/allocation.controller.ts
import {
  Body,
  Controller,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';
import { AllocationGatewayService } from './allocation.service';
import { AcceptRideDto, BroadcastRideDto } from './dto/allocation.dto';
import { JwtAuthGuard } from '../core/guards/jwtAuth.guard';

@Controller('allocation')
export class AllocationController {
  constructor(private readonly allocationService: AllocationGatewayService) {}

  @Post('rides/:rideId/broadcast')
  @UseGuards(JwtAuthGuard)
  async broadcastRide(
    @Param('rideId', ParseUUIDPipe) rideId: string, // ✅ شناسه سفر UUID است
    @Body() dto: BroadcastRideDto,
  ) {
    
    return this.allocationService.broadcastRide({
      rideId,
      searchRadiusKm: dto.searchRadiusKm || 3,
      maxDrivers: dto.maxDrivers || 10,
    });
  }

  @Patch('rides/:rideId/accept')
  @UseGuards(JwtAuthGuard)
  async acceptRide(
    @Param('rideId', ParseUUIDPipe) rideId: string, // ✅ شناسه سفر UUID است
    @Body() dto: AcceptRideDto,
    @Request() req: any,
  ) {
    return this.allocationService.acceptRide(
      rideId,
      dto.driverId,
      req.user.id,
    );
  }
}
