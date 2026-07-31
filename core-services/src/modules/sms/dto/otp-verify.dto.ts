import { Roles } from '../../auth/enums/user.role.enum'
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsPhoneNumber, IsString, Length, Matches } from 'class-validator';

export class OtpVerifyDto {
  @ApiProperty({ example: '09123456789' })
  @IsPhoneNumber('IR')
  @IsNotEmpty()
  mobile: string;

  @ApiProperty({ example: '123456' })
  @IsString()
  @Length(6, 6)
  @Matches(/^\d{6}$/)
  @IsNotEmpty()
  code: string;

  @ApiPropertyOptional({ example: 'علی محمدی' })
  @IsString()
  @IsOptional()
  fullName?: string;

  @ApiPropertyOptional({ enum: Roles, example: Roles.USER })
  @IsOptional()
  role?: Roles;

  @ApiPropertyOptional()
  @IsOptional()
  deviceInfo?: {
    deviceId?: string;
    userAgent?: string;
    ipAddress?: string;
  };
}