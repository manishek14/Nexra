import { IsLatitude, IsLongitude, IsNumber, IsOptional, IsString, IsUUID, Min } from 'class-validator';

export class CreateRideAllocationDto {
  @IsUUID()
  rideId: string;

  @IsLatitude()
  pickupLat: number;

  @IsLongitude()
  pickupLng: number;

  @IsOptional()
  @IsString()
  pickupAddress?: string;

  @IsLatitude()
  dropoffLat: number;

  @IsLongitude()
  dropoffLng: number;

  @IsOptional()
  @IsString()
  dropoffAddress?: string;

  @IsNumber()
  @Min(0)
  estimatedFare: number;

  @IsNumber()
  @Min(0)
  estimatedDistanceKm: number;

  @IsNumber()
  @Min(0)
  estimatedDurationSeconds: number;

  @IsNumber()
  riderId: number;

  @IsOptional()
  @IsString()
  vehicleType?: string;

  @IsOptional()
  @IsNumber()
  @Min(0.5)
  searchRadiusKm?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  maxDrivers?: number;
}

export class AcceptRideAllocationDto {
  @IsUUID()
  rideId: string;

  @IsNumber()
  driverId: number;

  @IsNumber()
  userId: number;
}
