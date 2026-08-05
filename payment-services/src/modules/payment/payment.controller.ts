import { Controller, BadRequestException } from '@nestjs/common';
import { MessagePattern, Payload, RpcException } from '@nestjs/microservices';
import { PaymentService } from './payment.service';
import { CreatePaymentDto, VerifyPaymentDto, RefundPaymentDto } from '../dto/payment.dto';

@Controller()
export class PaymentController {

  constructor(private readonly paymentService: PaymentService) {}

  @MessagePattern('payment_create')
  async createPayment(@Payload() dto: CreatePaymentDto) {
    
    try {
      if (!dto.userId || !dto.amount) {
        throw new BadRequestException('userId و amount الزامی هستند');
      }
      
      const result = await this.paymentService.requestPayment(dto);
      return result;
    } catch (error: any) {
      throw new RpcException({
        status: error.status || 500,
        message: error.message || 'خطا در ایجاد پرداخت',
        details: error.stack,
        service: 'payment-service',
        method: 'payment_create',
      });
    }
  }

  @MessagePattern('payment_verify')
  async verifyPayment(@Payload() dto: VerifyPaymentDto) {
    try {
      if (!dto.provider) {
        throw new BadRequestException('provider الزامی است');
      }
      
      if (!dto.orderId && !dto.trackId) {
        throw new BadRequestException('orderId یا trackId الزامی است');
      }
      
      const result = await this.paymentService.verifyPayment(dto);
      return result;
    } catch (error: any) {
      console.error('payment_verify error:', error);
      console.error('Error message:', error.message);
      throw new RpcException({
        status: error.status || 500,
        message: error.message || 'خطا در تایید پرداخت',
        details: error.stack,
        service: 'payment-service',
        method: 'payment_verify',
        receivedDto: dto,
      });
    }
  }

  @MessagePattern('payment_refund')
  async refundPayment(@Payload() dto: RefundPaymentDto) {
    try {
      if (!dto.orderId || !dto.amount) {
        throw new BadRequestException('orderId و amount الزامی هستند');
      }
      
      if (!dto.provider) {
        throw new BadRequestException('provider الزامی است');
      }
      
      const result = await this.paymentService.refundPayment(dto);
      
      return result;
    } catch (error: any) {
      console.error('payment_refund error:', error);
      console.error('Error message:', error.message);
      
      throw new RpcException({
        status: error.status || 500,
        message: error.message || 'خطا در بازگشت وجه',
        details: error.stack,
        service: 'payment-service',
        method: 'payment_refund',
      });
    }
  }
}