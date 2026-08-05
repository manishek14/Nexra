import { IsNumber, IsOptional, IsString, Min } from "class-validator";

export class VehicleInfoDto {
  @IsString()
  plate: string;

  @IsString()
  model: string;

  @IsString()
  color: string;

  @IsOptional()
  @IsNumber()
  @Min(1300)
  year?: number;
}