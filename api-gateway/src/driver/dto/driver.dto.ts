import { Type } from 'class-transformer';
import {
  IsArray,
  IsLatitude,
  IsLongitude,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { VehicleInfoDto } from './VehicleInfo.dto';

export class UpdateLocationDto {
  @IsLatitude({ message: 'عرض جغرافیایی (lat) معتبر نیست' })
  lat: number;

  @IsLongitude({ message: 'طول جغرافیایی (lng) معتبر نیست' })
  lng: number;
}

export class RegisterDriverDto {
  @IsNumber({}, { message: 'شناسه کاربر (userId) الزامی است و باید یک عدد باشد' })
  userId: number;

  @IsOptional()
  @IsString({ message: 'کد ملی (nationalId) باید یک رشته باشد' })
  nationalId?: string;

  @IsOptional()
  @ValidateNested({ message: 'اطلاعات وسیله نقلیه (vehicleInfo) معتبر نیست' })
  @Type(() => VehicleInfoDto)
  vehicleInfo?: VehicleInfoDto;

  @IsOptional()
  @IsArray({ message: 'انواع وسیله نقلیه (supportedVehicleTypes) باید یک آرایه باشند' })
  @IsString({ each: true, message: 'هر نوع وسیله نقلیه باید یک رشته باشد' })
  supportedVehicleTypes?: string[];

  @IsOptional()
  @IsString({ message: 'شماره گواهینامه (licenseNumber) باید یک رشته باشد' })
  licenseNumber?: string;

  @IsOptional()
  @IsString({ message: 'آدرس تصویر گواهینامه (licenseImageUrl) باید یک رشته باشد' })
  licenseImageUrl?: string;

  @IsOptional()
  @IsString({ message: 'آدرس تصویر پشت گواهینامه (licenseBackImageUrl) باید یک رشته باشد' })
  licenseBackImageUrl?: string;

  @IsOptional()
  @IsString({ message: 'آدرس تصویر چهره (faceImageUrl) باید یک رشته باشد' })
  faceImageUrl?: string;

  @IsOptional()
  @IsString({ message: 'آدرس تصویر وسیله نقلیه (vehicleImageUrl) باید یک رشته باشد' })
  vehicleImageUrl?: string;

  @IsOptional()
  @IsString({ message: 'آدرس تصویر پلاک (plateImageUrl) باید یک رشته باشد' })
  plateImageUrl?: string;

  @IsOptional()
  @IsString({ message: 'کد معرف (referralCode) باید یک رشته باشد' })
  referralCode?: string;

  @IsOptional()
  @IsString({ message: 'توضیحات (description) باید یک رشته باشد' })
  description?: string;
}

export class FindNearbyDriversDto {
  @IsLatitude({ message: 'عرض جغرافیایی (lat) معتبر نیست' })
  @IsNotEmpty({ message: 'عرض جغرافیایی (lat) الزامی است' })
  @Type(() => Number)
  lat: number;

  @IsLongitude({ message: 'طول جغرافیایی (lng) معتبر نیست' })
  @IsNotEmpty({ message: 'طول جغرافیایی (lng) الزامی است' })
  @Type(() => Number)
  lng: number;

  @IsNumber({}, { message: 'شعاع جستجو (radiusKm) باید یک عدد باشد' })
  @Min(0.5, { message: 'شعاع جستجو (radiusKm) باید حداقل ۰.۵ کیلومتر باشد' })
  @Max(50, { message: 'شعاع جستجو (radiusKm) نباید بیشتر از ۵۰ کیلومتر باشد' })
  @Type(() => Number)
  radiusKm: number;

  @IsNumber({}, { message: 'تعداد رانندگان (limit) باید یک عدد باشد' })
  @Min(1, { message: 'تعداد رانندگان (limit) باید حداقل ۱ باشد' })
  @Max(50, { message: 'تعداد رانندگان (limit) نباید بیشتر از ۵۰ باشد' })
  @Type(() => Number)
  @IsNotEmpty()
  limit?: number = 10;
}
