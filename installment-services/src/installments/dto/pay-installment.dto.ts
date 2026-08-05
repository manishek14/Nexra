import { IsNumber } from 'class-validator';

export class PayInstallmentDto {
  @IsNumber()
  paymentId: number ;

  @IsNumber()
  userId: number;
}
