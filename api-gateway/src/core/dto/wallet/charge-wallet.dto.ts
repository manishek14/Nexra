// core-services/src/modules/wallet/dto/charge-wallet.dto.ts
import { IsNumber, IsOptional, IsPositive, IsString } from 'class-validator';
import { Type } from 'class-transformer';
import { PaymentProvider } from '../../../shared/enums/payment-provider.enum';

export class ChargeWalletDto {
  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  userId: number;

  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  amount: number;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  provider?: PaymentProvider;
}

export class ChargeWalletCallbackDto {
  @IsOptional()
  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  userId?: number;

  @IsOptional()
  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  amount?: number;

  @IsOptional()
  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  orderId?: number;

  @IsString()
  paymentId: string;

  @IsString()
  @IsOptional()
  refNumber?: string;
}