// api-gateway/src/payment/dto/payment.dto.ts
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNumber, IsOptional, IsPositive, IsString } from 'class-validator';
import { Type } from 'class-transformer';
import { PaymentProvider } from '../../shared/enums/payment-provider.enum';

export class CreatePaymentDto {
  @ApiProperty({ example: 123 })
  @IsNumber()
  @IsPositive()
  @IsOptional()
  @Type(() => Number)
  orderId?: number;

  @ApiProperty({ example: 1 })
  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  userId: number;

  @ApiProperty({ example: 100000 })
  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  amount: number;

  @ApiProperty({ enum: PaymentProvider, example: PaymentProvider.ZIBAL })
  @IsEnum(PaymentProvider)
  provider: PaymentProvider;

  @ApiPropertyOptional({ example: 'پرداخت سفارش' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ example: '09123456789' })
  @IsString()
  @IsOptional()
  mobile?: string;
}

export class VerifyPaymentDto {
  @ApiProperty({ example: 123 })
  @IsNumber()
  @IsPositive()
  @IsOptional()
  @Type(() => Number)
  orderId?: number;

  @ApiProperty({ enum: PaymentProvider, example: PaymentProvider.ZIBAL })
  @IsEnum(PaymentProvider)
  provider: PaymentProvider;

  @ApiPropertyOptional({ example: 2808993485 })
  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  trackId?: number;

  @ApiPropertyOptional({ example: 123 })
  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  saleOrderId?: number;

  @ApiPropertyOptional({ example: 127926981246 })
  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  saleReferenceId?: number;

  @ApiPropertyOptional({ example: 'AF82041a2Bf6989c7ff9' })
  @IsString()
  @IsOptional()
  refId?: string;
}

export class RefundPaymentDto {
  @ApiProperty({ example: 123 })
  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  orderId: number;

  @ApiProperty({ enum: PaymentProvider, example: PaymentProvider.ZIBAL })
  @IsEnum(PaymentProvider)
  provider: PaymentProvider;

  @ApiPropertyOptional({ example: 2808993485 })
  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  trackId?: number;

  @ApiPropertyOptional({ example: 123 })
  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  saleOrderId?: number;

  @ApiPropertyOptional({ example: 127926981246 })
  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  saleReferenceId?: number;

  @ApiProperty({ example: 50000 })
  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  amount: number;

  @ApiPropertyOptional({ example: 'استرداد بخشی از مبلغ' })
  @IsString()
  @IsOptional()
  description?: string;
}