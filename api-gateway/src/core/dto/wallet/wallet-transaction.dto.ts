import { IsEnum, IsNotEmpty, IsNumber, IsOptional, IsPositive, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TransactionType } from '../../../shared/enums/transaction-type.enum';

export class WalletTransactionDto {
  @ApiProperty({ description: 'شناسه کاربر', example: 1 })
  @IsNumber()
  @IsPositive()
  @IsNotEmpty()
  userId!: number;

  @ApiProperty({ description: 'نوع تراکنش', enum: TransactionType })
  @IsEnum(TransactionType)
  @IsNotEmpty()
  type!: TransactionType;

  @ApiProperty({ description: 'مبلغ (به تومان)', example: 100000 })
  @IsNumber()
  @IsPositive()
  @IsNotEmpty()
  amount!: number;

  @ApiPropertyOptional({ description: 'توضیحات', example: 'شارژ کیف پول' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ description: 'شناسه کاربر مقصد (برای انتقال)', example: 2 })
  @IsNumber()
  @IsPositive()
  @IsOptional()
  targetUserId?: number;
}