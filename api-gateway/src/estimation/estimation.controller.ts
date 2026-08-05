import { Body, Controller, Post } from '@nestjs/common';
import { EstimationGatewayService } from './estimation.service';
import { EstimateFareDto } from './dto/estimate-fare.dto';
import { Public } from '../core/decorators/IsPublic.decorator';

@Controller('estimation')
export class EstimationController {
  constructor(private readonly estimationService: EstimationGatewayService) {}

  @Post('fare')
  @Public()
  async estimateFare(@Body() dto: EstimateFareDto) {
    return this.estimationService.estimateFare(dto);
  }
}
