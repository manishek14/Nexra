import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { EstimateFareUseCase } from './application/estimate-fare.usecase';
import { EstimateFareDto } from './dto/estimate-fare.dto';

@Controller()
export class EstimationController {
  constructor(private readonly estimateFareUseCase: EstimateFareUseCase) {}

  @MessagePattern('estimation_fare')
  async estimateFare(@Payload() dto: EstimateFareDto) {
    return this.estimateFareUseCase.execute({
      pickup: dto.pickup,
      dropoff: dto.dropoff,
      waypoints: dto.waypoints,
      vehicleType: dto.vehicleType ?? 'ECONOMY',
      discountAmount: dto.discountAmount,
    });
  }
}
