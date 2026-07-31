import { IsNotEmpty, IsString } from 'class-validator';

export class RefreshTokenDto {
  @IsString({ message: 'توکن تازه‌سازی باید یک رشته متنی باشد' })
  @IsNotEmpty({ message: 'توکن تازه‌سازی الزامی است' })
  refreshToken: string;
}
