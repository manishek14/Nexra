import { Controller } from '@nestjs/common';
import { MessagePattern, Payload, RpcException } from '@nestjs/microservices';
import { BroadcastRideOfferUseCase, AcceptRideUseCase } from './application/allocation.usecases';

@Controller()
export class AllocationController {
  constructor(
    private readonly broadcastUseCase: BroadcastRideOfferUseCase,
    private readonly acceptUseCase: AcceptRideUseCase,
  ) {}

  @MessagePattern('allocation_broadcast')
  async broadcast(@Payload() dto: any) {
    try {
      if (!dto.rideId) {
        throw new Error('rideId is required');
      }
      
      const result = await this.broadcastUseCase.execute({
        rideId: dto.rideId,
        searchRadiusKm: dto.searchRadiusKm || 3,
        maxDrivers: dto.maxDrivers || 10,
        riderId: 0,
        pickup: {
          lat: 0,
          lng: 0,
          address: ''
        },
        dropoff: {
          lat: 0,
          lng: 0,
          address: ''
        },
        estimatedFare: 0,
        estimatedDistanceKm: 0,
        estimatedDurationSeconds: 0
      });
      return result;
    } catch (error : any) {
      console.log(`Error in broadcast:`, error);
      throw new RpcException({
        status: error.status || 500,
        message: error.message || 'Internal server error',
      });
    }
  }

  @MessagePattern('allocation_accept')
  async accept(@Payload() dto: any) {
    try {
      const result = await this.acceptUseCase.execute(
        String(dto.driverId),
        dto.userId,
        dto.rideId,
      );
      return result;
    } catch (error : any) {
      console.log(`Error in accept:`, error);
      throw new RpcException({
        status: error.status || 500,
        message: error.message || 'Internal server error',
      });
    }
  }
}