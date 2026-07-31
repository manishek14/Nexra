import { IsNumber, IsOptional, IsPositive } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class CreateWalletDto {
  @ApiPropertyOptional({ description: 'شناسه کاربر', example: 1 })
  @IsNumber()
  @IsPositive()
  userId!: number;

  @ApiPropertyOptional({ description: 'موجودی اولیه', example: 0, default: 0 })
  @IsNumber()
  @IsOptional()
  initialBalance?: number = 0;
}