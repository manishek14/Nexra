// taxi-services/src/modules/estimation/dto/estimate-fare.dto.ts
import { Type } from 'class-transformer';
import {
  IsArray,
  IsEnum,
  IsLatitude,
  IsLongitude,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { VehicleType } from '../domain/fare-calculator.algorithm';

export class PointDto {
  @IsLatitude({ message: 'عرض جغرافیایی (lat) معتبر نیست' })
  @IsNotEmpty({ message: 'عرض جغرافیایی (lat) الزامی است' })
  lat: number;

  @IsLongitude({ message: 'طول جغرافیایی (lng) معتبر نیست' })
  @IsNotEmpty({ message: 'طول جغرافیایی (lng) الزامی است' })
  lng: number;

  @IsOptional()
  @IsString({ message: 'آدرس باید یک رشته باشد' })
  address?: string;
}

export class EstimateFareDto {
  @IsObject({ message: 'نقطه‌ی مبدا (pickup) الزامی است و باید یک شیء معتبر باشد' })
  @ValidateNested({ message: 'نقطه‌ی مبدا (pickup) معتبر نیست' })
  @Type(() => PointDto)
  @IsNotEmpty({ message: 'نقطه‌ی مبدا (pickup) الزامی است' })
  pickup: PointDto;

  @IsObject({ message: 'نقطه‌ی مقصد (dropoff) الزامی است و باید یک شیء معتبر باشد' })
  @ValidateNested({ message: 'نقطه‌ی مقصد (dropoff) معتبر نیست' })
  @Type(() => PointDto)
  @IsNotEmpty({ message: 'نقطه‌ی مقصد (dropoff) الزامی است' })
  dropoff: PointDto;

  @IsOptional()
  @IsArray({ message: 'نقاط میانی (waypoints) باید یک آرایه باشند' })
  @ValidateNested({ each: true, message: 'هر نقطه‌ی میانی باید معتبر باشد' })
  @Type(() => PointDto)
  waypoints?: PointDto[];

  @IsOptional()
  @IsEnum(['ECONOMY', 'PREMIUM', 'XL', 'BIKE', 'PET', 'LUXURY'], {
    message: 'نوع وسیله نقلیه (vehicleType) باید یکی از ECONOMY, PREMIUM, XL, BIKE, PET, LUXURY باشد',
  })
  vehicleType?: VehicleType;

  @IsOptional()
  @IsNumber({}, { message: 'مبلغ تخفیف (discountAmount) باید یک عدد باشد' })
  @Min(0, { message: 'مبلغ تخفیف (discountAmount) نمی‌تواند منفی باشد' })
  discountAmount?: number;
}