// payment-service/src/modules/payment/dto/payment.dto.ts
import { IsEnum, IsNumber, IsOptional, IsPositive, IsString } from 'class-validator';
import { Type } from 'class-transformer';
import { PaymentProvider } from '../domain/payment-provider.enum';

export class CreatePaymentDto {
  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  orderId: number;

  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  userId: number;

  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  amount: number;

  @IsEnum(PaymentProvider)
  provider: PaymentProvider;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsOptional()
  mobile?: string;

  @IsString()
  @IsOptional()
  nationalCode?: string;
}

export class VerifyPaymentDto {
  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  @IsOptional()
  orderId?: number;

  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  @IsOptional()
  saleOrderId?: number;

  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  @IsOptional()
  saleReferenceId?: number;

  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  @IsOptional()
  trackId?: number;  

  @IsString()
  @IsOptional()
  refId?: string;  

  @IsEnum(PaymentProvider)
  provider: PaymentProvider;
}

export class RefundPaymentDto {
  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  orderId: number;

  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  saleOrderId?: number;

  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  saleReferenceId?: number;

  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  trackId?: number;      

  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  amount: number;

  @IsString()
  @IsOptional()
  description?: string;

  @IsEnum(PaymentProvider)
  provider: PaymentProvider;
}

export class InquiryPaymentDto {
  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  orderId: number;

  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  saleOrderId?: number;

  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  saleReferenceId?: number;

  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  trackId?: number;

  @IsEnum(PaymentProvider)
  provider: PaymentProvider;
}