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
  @IsNotEmpty({ message: 'شماره تلفن الزامی است' })
  phone!: string;

  @ApiProperty({
    description: 'ایمیل کاربر',
    example: 'user@example.com',
  })
  @IsEmail({}, { message: 'ایمیل معتبر نیست' })
  @IsOptional()
  email: string;

  @ApiProperty({
    description: 'رمز عبور کاربر (حداقل ۶ کاراکتر)',
    example: '123456',
  })
  @IsString()
  @MinLength(6, { message: 'رمز عبور باید حداقل ۶ کاراکتر باشد' })
  @IsOptional()
  password!: string;

  @ApiProperty({
    description: 'نام کامل کاربر',
    example: 'علی محمدی',
  })
  @IsString()
  @IsOptional()
  fullName: string;

  @ApiPropertyOptional({
    description: 'آواتار کاربر',
    example: 'avatar.jpg',
  })
  @IsString()
  @IsOptional()
  avatar?: string;

  @ApiPropertyOptional({
    description: 'موجودی اولیه کیف پول (به تومان)',
    example: 100000,
    default: 0,
  })
  @Type(() => Number)
  @IsNumber({}, { message: 'موجودی باید یک عدد باشد' })
  @Min(0, { message: 'موجودی نمی‌تواند منفی باشد' })
  @IsOptional()
  initialBalance?: number = 0;

  @ApiPropertyOptional({
    description: 'وضعیت کیف پول',
    example: true,
    default: true,
  })
  @IsOptional()
  walletIsActive?: boolean = true;
}