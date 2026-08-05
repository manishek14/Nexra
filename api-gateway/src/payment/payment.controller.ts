import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PaymentService } from './payment.service';
import { CreatePaymentDto, RefundPaymentDto } from './dto/payment.dto';
import { JwtAuthGuard } from '../core/guards/jwtAuth.guard';
import { Public } from '../core/decorators/IsPublic.decorator';
import { PaymentProvider } from '@/shared/enums/payment-provider.enum';

@ApiTags('Payment')
@Controller('payment')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Post('create')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async createPayment(@Body() dto: CreatePaymentDto) {
    return this.paymentService.createPayment(dto);
  }

  @Get('verify')
  @Public()
  async verifyPayment(@Query() query: any) {

    const isMellat =
      query.ResCode !== undefined ||
      query.SaleOrderId !== undefined ||
      query.SaleReferenceId !== undefined;

    if (isMellat) {
      const resCode = String(query.ResCode ?? '');
      const successFlag =
        query.success === 'true' ||
        query.success === true ||
        resCode === '0';

      if (!successFlag) {
         return {
          success: false,
          message: `پرداخت ناموفق بود (کد ${resCode})`,
          status: resCode,
        };
      }

      const dto = {
        orderId: Number(query.SaleOrderId),
        saleOrderId: Number(query.SaleOrderId),
        saleReferenceId: Number(query.SaleReferenceId),
        refId: query.RefId,
        provider: PaymentProvider.MELLAT,
      };

      return this.paymentService.verifyPayment(dto);
    }

    if (query.trackId) {
      const dto = {
        trackId: Number(query.trackId),
        provider: PaymentProvider.ZIBAL,
      };
      
      return this.paymentService.verifyPayment(dto);
    }

    return {
      success: false,
      message: 'پارامتر trackId یا پارامترهای Mellat یافت نشد',
    };
  }

  @Post('refund')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async refundPayment(@Body() dto: RefundPaymentDto) {
    return this.paymentService.refundPayment(dto);
  }

  @Get('status')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async getPaymentStatus(@Query('paymentId') paymentId: string) {
    return this.paymentService.send('payment_status', { paymentId });
  }
}
