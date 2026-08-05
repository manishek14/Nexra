import { Type } from 'class-transformer';
import {
  IsLatitude,
  IsLongitude,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';

export class AcceptRideDto {
  @IsNumber({}, { message: 'شناسه راننده (driverId) الزامی است و باید یک عدد باشد' })
  @Min(1, { message: 'شناسه راننده (driverId) باید حداقل ۱ باشد' })
  driverId: number;
}

export class BroadcastRideDto {
  @IsOptional()
  @IsNumber({}, { message: 'شعاع جستجو (searchRadiusKm) باید یک عدد باشد' })
  @Min(0.5, { message: 'شعاع جستجو (searchRadiusKm) باید حداقل ۰.۵ کیلومتر باشد' })
  searchRadiusKm?: number;

  @IsOptional()
  @IsNumber({}, { message: 'حداکثر تعداد راننده (maxDrivers) باید یک عدد باشد' })
  @Min(1, { message: 'حداکثر تعداد راننده (maxDrivers) باید حداقل ۱ باشد' })
  maxDrivers?: number;
}
