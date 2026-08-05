import { IsNumber, IsOptional, IsString, Min } from "class-validator";

export class VehicleInfoDto {
  @IsString({ message: 'پلاک (plate) الزامی است و باید یک رشته باشد' })
  plate: string;

  @IsString({ message: 'مدل (model) الزامی است و باید یک رشته باشد' })
  model: string;

  @IsString({ message: 'رنگ (color) الزامی است و باید یک رشته باشد' })
  color: string;

  @IsOptional()
  @IsNumber({}, { message: 'سال (year) باید یک عدد باشد' })
  @Min(1300, { message: 'سال (year) باید حداقل ۱۳۰۰ باشد' })
  year?: number;
}
