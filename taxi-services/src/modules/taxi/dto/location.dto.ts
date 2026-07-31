import { ApiProperty } from "@nestjs/swagger";
import { IsNotEmpty, IsNumber, IsString } from "class-validator";

export class LocationDto {
  @ApiProperty({ description: 'عرض جغرافیایی', example: 35.6892 })
  @IsNumber()
  @IsNotEmpty()
  lat: number;

  @ApiProperty({ description: 'طول جغرافیایی', example: 51.3890 })
  @IsNumber()
  @IsNotEmpty()
  lng: number;

  @ApiProperty({ description: 'آدرس کامل', example: 'میدان آزادی، تهران' })
  @IsString()
  @IsNotEmpty()
  address: string;
}