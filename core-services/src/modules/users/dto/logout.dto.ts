// core-services/src/modules/auth/dto/logout.dto.ts
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';
import { Type } from 'class-transformer';

export class LogoutDto {
  @ApiProperty({
    description: 'شناسه کاربر',
    example: 1,
  })
  @IsNumber()
  @IsNotEmpty()
  @Type(() => Number)
  userId: number;

  @ApiPropertyOptional({
    description: 'رفرش توکن (برای خروج از یک دستگاه خاص)',
    example: 'eyJhbGciOiJIUzI1NiIs...',
  })
  @IsString()
  @IsOptional()
  refreshToken?: string;
}