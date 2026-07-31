// api-gateway/src/modules/ride/dto/update-ride.dto.ts
import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { RideStatus } from '../enums/ride-status.enum';
import { LocationDto } from './location.dto';

export class UpdateTaxiDto {
  @ApiPropertyOptional({
    description: 'نوع سرویس',
    enum: RideStatus,
    example: RideStatus.ACCEPTED,
  })
  @IsEnum(RideStatus)
  @IsOptional()
  status?: RideStatus;

  @ApiPropertyOptional({
    description: 'موقعیت مبدا',
    type: LocationDto,
  })
  @ValidateNested()
  @Type(() => LocationDto)
  @IsOptional()
  pickupLocation?: LocationDto;

  @ApiPropertyOptional({
    description: 'موقعیت مقصد',
    type: LocationDto,
  })
  @ValidateNested()
  @Type(() => LocationDto)
  @IsOptional()
  dropoffLocation?: LocationDto;

  @ApiPropertyOptional({
    description: 'نقاط میانی',
    type: [LocationDto],
  })
  @ValidateNested({ each: true })
  @Type(() => LocationDto)
  @IsOptional()
  waypoints?: LocationDto[];

  @ApiPropertyOptional({
    description: 'مبلغ تخفیف (به ریال)',
    example: 2000,
  })
  @IsNumber()
  @Min(0)
  @IsOptional()
  discountAmount?: number;

  @ApiPropertyOptional({
    description: 'توضیحات اضافی',
    example: 'لطفاً زنگ بزنید',
  })
  @IsString()
  @IsOptional()
  note?: string;

  @ApiPropertyOptional({
    description: 'دلیل لغو',
    example: 'مسافر منصرف شد',
  })
  @IsString()
  @IsOptional()
  cancellationReason?: string;

  @ApiPropertyOptional({
    description: 'آیا توسط مسافر لغو شده؟',
    example: true,
  })
  @IsBoolean()
  @IsOptional()
  isCancelledByRider?: boolean;

  @ApiPropertyOptional({
    description: 'آیا توسط راننده لغو شده؟',
    example: false,
  })
  @IsBoolean()
  @IsOptional()
  isCancelledByDriver?: boolean;
}