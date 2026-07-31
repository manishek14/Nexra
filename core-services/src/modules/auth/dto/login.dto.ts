// core-services/src/modules/auth/dto/login.dto.ts
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsPhoneNumber, IsString, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({ description: 'شماره موبایل', example: '09123456789' })
  @IsPhoneNumber('IR')
  @IsNotEmpty()
  mobile: string;

  @ApiProperty({ description: 'رمز عبور', example: '123456' })
  @IsString()
  @MinLength(6)
  @IsNotEmpty()
  password: string;

  @ApiPropertyOptional({ description: 'شناسه دستگاه' })
  @IsString()
  @IsOptional()
  deviceId?: string;

  @ApiPropertyOptional({ description: 'مرورگر/سیستم‌عامل' })
  @IsString()
  @IsOptional()
  userAgent?: string;

  @ApiPropertyOptional({ description: 'آدرس IP' })
  @IsString()
  @IsOptional()
  ipAddress?: string;
}