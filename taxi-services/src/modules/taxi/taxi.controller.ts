import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { TaxiService } from './taxi.service';
import { CreateTaxiDto } from './dto/create-taxi.dto';
import { UpdateTaxiDto } from './dto/update-ride.dto';

@Controller()
export class TaxiController {
  constructor(private readonly taxiService: TaxiService) {}

  @MessagePattern('ride_create')
  async createRide(@Payload() dto: CreateTaxiDto) {
    return this.taxiService.createRide(dto);
  }

  @MessagePattern('ride_complete')
  async completeRide(@Payload() data: { rideId: string }) {
    return this.taxiService.completeRide(data.rideId);
  }

  @MessagePattern('ride_get_by_id')
  async getRide(@Payload() data: { rideId: string }) {
    return this.taxiService.getRide(data.rideId);
  }

  @MessagePattern('ride_get_user_rides')
  async getUserRides(@Payload() data: { userId: number }) {
    return this.taxiService.getUserRides(data.userId);
  }

  @MessagePattern('ride_update')
  async updateRide(
    @Payload() data: { rideId: string; dto: UpdateTaxiDto },
  ) {
    return this.taxiService.updateRide(data.rideId, data.dto);
  }

  @MessagePattern('ride_cancel')
  async cancelRide(
    @Payload() data: { rideId: string; reason: string },
  ) {
    return this.taxiService.cancelRide(data.rideId, data.reason);
  }
}
