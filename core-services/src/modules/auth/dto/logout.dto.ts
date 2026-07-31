import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';
import { Type } from 'class-transformer';

export class LogoutDto {
  @ApiProperty({ example: 1 })
  @IsNumber()
  @IsNotEmpty()
  @Type(() => Number)
  userId: number;

  @ApiPropertyOptional({ example: 'eyJhbGciOiJIUzI1NiIs...' })
  @IsString()
  @IsOptional()
  refreshToken?: string;
}