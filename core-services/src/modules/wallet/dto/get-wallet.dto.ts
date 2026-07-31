import { IsNumber, IsPositive } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class GetWalletDto {
  @ApiProperty({ description: 'شناسه کاربر', example: 1 })
  @IsNumber()
  @IsPositive()
  userId!: number;
}