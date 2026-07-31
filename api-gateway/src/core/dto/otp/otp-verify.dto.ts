import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsPhoneNumber, IsString, Length, Matches } from 'class-validator';

export class OtpVerifyDto {
  @ApiProperty({
    description: 'شماره موبایل کاربر',
    example: '09123456789',
  })
  @IsPhoneNumber('IR', { message: 'شماره موبایل معتبر نیست' })
  @IsNotEmpty({ message: 'شماره موبایل الزامی است' })
  mobile!: string;

  @ApiProperty({
    description: 'کد تایید ۶ رقمی',
    example: '123456',
  })
  @IsString({ message: 'کد باید یک رشته متنی باشد' })
  @Length(6, 6, { message: 'کد باید دقیقاً ۶ رقم باشد' })
  @Matches(/^\d{6}$/, { message: 'کد باید فقط شامل اعداد باشد' })
  @IsNotEmpty({ message: 'کد تایید الزامی است' })
  code!: string;
}