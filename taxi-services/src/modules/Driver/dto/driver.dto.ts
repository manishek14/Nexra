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
  @IsLatitude()
  lat: number;

  @IsLongitude()
  lng: number;
}

export class RegisterDriverDto {
  @IsNumber()
  userId: number;

  @IsOptional()
  @IsString()
  nationalId?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => VehicleInfoDto)
  vehicleInfo?: VehicleInfoDto;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  supportedVehicleTypes?: string[];

  @IsOptional()
  @IsString()
  licenseNumber?: string;

  @IsOptional()
  @IsString()
  licenseImageUrl?: string;

  @IsOptional()
  @IsString()
  licenseBackImageUrl?: string;

  @IsOptional()
  @IsString()
  faceImageUrl?: string;

  @IsOptional()
  @IsString()
  vehicleImageUrl?: string;

  @IsOptional()
  @IsString()
  plateImageUrl?: string;

  @IsOptional()
  @IsString()
  referralCode?: string;

  @IsOptional()
  @IsString()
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
  limit?: number = 10;
}

export class AcceptRideDto {
  @IsString()
  rideId: string;

  @IsNumber()
  driverId: number;
}
