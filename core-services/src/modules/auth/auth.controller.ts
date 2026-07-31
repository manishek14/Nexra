// core-services/src/modules/auth/auth.controller.ts
import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refreshToken.dto';
import { OtpRequestDto } from '../sms/dto/otp-request.dto';
import { OtpVerifyDto } from '../sms/dto/otp-verify.dto';
import { LogoutDto } from './dto/logout.dto';
import { LogoutAllDto } from './dto/logout-all.dto';
import { SmsService } from '../sms/sms.service';

@Controller()
export class AuthController {
  constructor(
    private authService: AuthService,
    private smsService: SmsService
  ) {}

  // ============================================
  // 🔐 TRADITIONAL AUTH
  // ============================================

  @MessagePattern('auth_register')
  async register(@Payload() dto: RegisterDto) {
    return this.authService.register(dto.mobile, dto.password, dto.role);
  }

  @MessagePattern('auth_login')
  async login(@Payload() dto: LoginDto) {
    const user = await this.authService.validateUser(dto.mobile, dto.password);
    return this.authService.login(user, {
      deviceId: dto.deviceId,
      userAgent: dto.userAgent,
      ipAddress: dto.ipAddress,
    });
  }

  @MessagePattern('auth_refresh')
  async refreshToken(@Payload() dto: RefreshTokenDto) {
    return this.authService.refreshTokens(dto.refreshToken);
  }

  @MessagePattern('auth_request_login_otp')
  async requestLoginOtp(@Payload() dto: OtpRequestDto) {
    this.smsService.generateAndSendCode(dto.mobile);
    return { success: true, message: 'code sent.' }
  }

  @MessagePattern('auth_verify_otp')
  async verifyOtp(@Payload() dto: OtpVerifyDto) {
    return this.authService.verifyLoginOtp(
      dto.mobile,
      dto.code,
      dto.fullName,
      dto.deviceInfo,
    );
  }

  @MessagePattern('auth_logout')
  async logout(@Payload() dto: LogoutDto) {
    await this.authService.logout(dto.userId, dto.refreshToken);
    return { success: true, message: 'Logged out successfully' };
  }

  @MessagePattern('auth_logout_all')
  async logoutAll(@Payload() dto: LogoutAllDto) {
    await this.authService.logoutAllDevices(dto.userId);
    return { success: true, message: 'Logged out from all devices' };
  }
}