import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsEmail, IsOptional, IsPhoneNumber, IsString, MinLength } from 'class-validator';
import { Roles } from '../../../shared/enums/user.role.enum';

export class UpdateUserDto {
  @ApiPropertyOptional({ description: 'شماره موبایل', example: '09123456789' })
  @IsPhoneNumber('IR', { message: 'شماره موبایل معتبر نیست' })
  @IsOptional()
  phone?: string;

  @ApiPropertyOptional({ description: 'ایمیل', example: 'user@example.com' })
  @IsEmail({}, { message: 'ایمیل معتبر نیست' })
  @IsOptional()
  email?: string;

  @ApiPropertyOptional({ description: 'رمز عبور (حداقل ۶ کاراکتر)', example: '123456' })
  @IsString()
  @MinLength(6, { message: 'رمز عبور باید حداقل ۶ کاراکتر باشد' })
  @IsOptional()
  password?: string;

  @ApiPropertyOptional({ description: 'نام کامل', example: 'علی محمدی' })
  @IsString()
  @IsOptional()
  fullName?: string;

  @ApiPropertyOptional({ description: 'آواتار', example: 'avatar.jpg' })
  @IsString()
  @IsOptional()
  avatar?: string;

  @ApiPropertyOptional({ description: 'وضعیت تایید شماره', example: true })
  @IsBoolean()
  @IsOptional()
  isPhoneVerified?: boolean;

  @ApiPropertyOptional({ description: 'وضعیت بن', example: false })
  @IsBoolean()
  @IsOptional()
  isBanned?: boolean;

  @ApiPropertyOptional({ description: 'نقش کاربر', enum: Roles, example: Roles.USER })
  @IsOptional()
  role?: Roles;
}