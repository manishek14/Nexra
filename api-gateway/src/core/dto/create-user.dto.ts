import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPhoneNumber,
  IsString,
  Min,
  MinLength,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateUserDto {
  @ApiProperty({
    description: 'شماره تلفن کاربر',
    example: '09123456789',
  })
  @IsPhoneNumber('IR', { message: 'شماره تلفن معتبر نیست' })
  @IsNotEmpty({ message: 'شماره تلفن نمی‌تواند خالی باشد' })
  phone: string;

  @ApiProperty({
    description: 'ایمیل کاربر',
    example: 'user@example.com',
  })
  @IsEmail({}, { message: 'ایمیل معتبر نیست' })
  @IsNotEmpty({ message: 'ایمیل نمی‌تواند خالی باشد' })
  email: string;

  @ApiProperty({
    description: 'رمز عبور کاربر (حداقل ۶ کاراکتر)',
    example: '123456',
  })
  @IsString()
  @MinLength(6, { message: 'رمز عبور باید حداقل ۶ کاراکتر باشد' })
  @IsNotEmpty({ message: 'رمز عبور نمی‌تواند خالی باشد' })
  password: string;

  @ApiProperty({
    description: 'نام کامل کاربر',
    example: 'علی محمدی',
  })
  @IsString()
  @IsNotEmpty({ message: 'نام کامل نمی‌تواند خالی باشد' })
  fullName: string;

  @ApiPropertyOptional({
    description: 'آواتار کاربر',
    example: 'avatar.jpg',
  })
  @IsString()
  @IsOptional()
  avatar?: string;

  @ApiPropertyOptional({
    description: 'وضعیت کیف پول',
    example: true,
    default: true,
  })
  @IsOptional()
  walletIsActive?: boolean = true;

  @ApiPropertyOptional({
    description: 'موجودی اولیه کیف پول',
    example: 0,
    default: 0,
  })
  @IsNumber()
  @IsOptional()
  initialBalance?: number = 0;
}
