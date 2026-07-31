import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { RideType } from '../enums/ride-type.enum';
import { LocationDto } from './location.dto';


export class CreateTaxiDto {
  @ApiProperty({ description: 'شناسه مسافر (کاربر)', example: 1 })
  @IsNumber()
  @IsNotEmpty()
  riderId: number;

  @ApiProperty({
    description: 'نوع سرویس',
    enum: RideType,
    default: RideType.ECONOMY,
    example: RideType.ECONOMY,
  })
  @IsEnum(RideType)
  @IsOptional()
  rideType?: RideType;

  @ApiProperty({
    description: 'موقعیت مبدا',
    type: LocationDto,
    example: {
      lat: 35.6892,
      lng: 51.3890,
      address: 'میدان آزادی، تهران',
    },
  })
  @ValidateNested()
  @Type(() => LocationDto)
  @IsObject()
  @IsNotEmpty()
  pickupLocation: LocationDto;

  @ApiProperty({
    description: 'موقعیت مقصد',
    type: LocationDto,
    example: {
      lat: 35.6992,
      lng: 51.3990,
      address: 'فرودگاه مهرآباد، تهران',
    },
  })
  @ValidateNested()
  @Type(() => LocationDto)
  @IsObject()
  @IsNotEmpty()
  dropoffLocation: LocationDto;

  @ApiPropertyOptional({
    description: 'نقاط میانی (اختیاری)',
    type: [LocationDto],
    example: [
      { lat: 35.6900, lng: 51.3900, address: 'میدان انقلاب' },
    ],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => LocationDto)
  @IsOptional()
  waypoints?: LocationDto[];

  @ApiPropertyOptional({
    description: 'مبلغ تخفیف (به ریال)',
    example: 2000,
    minimum: 0,
  })
  @IsNumber()
  @Min(0, { message: 'مبلغ تخفیف نمی‌تواند منفی باشد' })
  @IsOptional()
  discountAmount?: number;

  @ApiPropertyOptional({
    description: 'توضیحات اضافی',
    example: 'لطفاً با صندلی کودک بیایید',
  })
  @IsString()
  @IsOptional()
  note?: string;

  @ApiPropertyOptional({
    description: 'آیا توسط مسافر لغو شده؟',
    default: false,
  })
  @IsBoolean()
  @IsOptional()
  isCancelledByRider?: boolean;

  @ApiPropertyOptional({
    description: 'دلیل لغو (اگر لغو شده)',
    example: 'مسافر منصرف شد',
  })
  @IsString()
  @IsOptional()
  cancellationReason?: string;

  @ApiPropertyOptional({
    description: 'شناسه پرداخت (اگر از قبل پرداخت شده)',
    example: 'pay_123',
  })
  @IsUUID()
  @IsOptional()
  paymentId?: string;
    distanceInKm: number;
    durationInSeconds: number;
}