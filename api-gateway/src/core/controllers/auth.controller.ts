import { Body, Controller, Post, UnauthorizedException } from '@nestjs/common';
import { CoreService } from '../core.service';
import { OtpRequestDto } from '../dto/otp/otp-request.dto';
import { OtpVerifyDto } from '../dto/otp/otp-verify.dto';
import { Public } from '../decorators/IsPublic.decorator';
import { RegisterDto } from '../dto/auth/register.dto';
import { LoginDto } from '../dto/auth/login.dto';
import { RefreshTokenDto } from '../dto/auth/refreshToken.dto';
import { LogoutDto } from '../dto/auth/logout.dto';
import { LogoutAllDto } from '../dto/auth/logout-all.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly coreService: CoreService) {}

  @Post('register')
  @Public()
  async register(@Body() dto: RegisterDto) {
    return this.coreService.send('auth_register', dto);
  }

  @Post('login')
  @Public()
  async login(@Body() dto: LoginDto) {
    return this.coreService.send('auth_login', dto);
  }

  @Post('refresh-token')
  @Public()
  async refreshToken(@Body() dto: RefreshTokenDto) {
    if (!dto.refreshToken) {
      throw new UnauthorizedException('Refresh token missing!');
    }
    return this.coreService.send('auth_refresh', dto);
  }

  @Post('request-otp')
  @Public()
  async requestOtp(@Body() dto: OtpRequestDto) {
    return this.coreService.send('auth_request_login_otp', dto);
  }

  @Post('verify-otp')
  @Public()
  async verifyOtp(@Body() dto: OtpVerifyDto) {
    return this.coreService.send('auth_verify_otp', dto);
  }

  @Post('logout')
  async logout(@Body() dto: LogoutDto) {
    return this.coreService.send('auth_logout', dto);
  }

  @Post('logout-all')
  async logoutAll(@Body() dto: LogoutAllDto) {
    return this.coreService.send('auth_logout_all', dto);
  }
}