import { IsNumber } from 'class-validator';

export class PayInstallmentDto {
  @IsNumber()
  userId: number;
}
