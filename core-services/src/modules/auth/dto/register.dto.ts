import { IsString, IsEnum, IsOptional, IsNotEmpty, Matches, MinLength } from 'class-validator';
import { Roles } from '../enums/user.role.enum';

export class RegisterDto {
  @IsString({ message: 'شماره موبایل باید یک رشته متنی باشد' })
  @IsNotEmpty({ message: 'شماره موبایل الزامی است' })
  @Matches(/^09\d{9}$/, { message: 'شماره موبایل باید با الگوی شماره موبایل ایرانی (09xxxxxxxxx) مطابقت داشته باشد' })
  mobile: string;

  @IsString({ message: 'رمز عبور باید یک رشته متنی باشد' })
  @IsNotEmpty({ message: 'رمز عبور الزامی است' })
  @MinLength(6, { message: 'رمز عبور باید حداقل 6 کاراکتر باشد' })
  password: string;

  @IsOptional()
  @IsEnum(Roles, { message: 'نقش کاربری معتبر نیست' })
  role?: Roles;
}
