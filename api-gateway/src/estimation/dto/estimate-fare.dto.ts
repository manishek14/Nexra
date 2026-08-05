import { Type } from 'class-transformer';
import {
  IsArray,
  IsEnum,
  IsLatitude,
  IsLongitude,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';

export class PointDto {
  @IsLatitude({ message: 'عرض جغرافیایی (lat) معتبر نیست' })
  lat: number;

  @IsLongitude({ message: 'طول جغرافیایی (lng) معتبر نیست' })
  lng: number;

  @IsOptional()
  @IsString({ message: 'آدرس باید یک رشته باشد' })
  address?: string;
}

export class EstimateFareDto {
  @IsObject({ message: 'نقطه‌ی مبدا (pickup) الزامی است و باید یک شیء معتبر باشد' })
  @ValidateNested({ message: 'نقطه‌ی مبدا (pickup) الزامی است و باید معتبر باشد' })
  @Type(() => PointDto)
  pickup: PointDto;

  @IsObject({ message: 'نقطه‌ی مقصد (dropoff) الزامی است و باید یک شیء معتبر باشد' })
  @ValidateNested({ message: 'نقطه‌ی مقصد (dropoff) الزامی است و باید معتبر باشد' })
  @Type(() => PointDto)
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
  vehicleType?: string;

  @IsOptional()
  @IsNumber({}, { message: 'مبلغ تخفیف (discountAmount) باید یک عدد باشد' })
  @Min(0, { message: 'مبلغ تخفیف (discountAmount) نمی‌تواند منفی باشد' })
  discountAmount?: number;
}
