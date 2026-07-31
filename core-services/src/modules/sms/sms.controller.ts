import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { SmsService } from './sms.service';
import { OtpRequestDto } from './dto/otp-request.dto';
import { OtpVerifyDto } from './dto/otp-verify.dto';

@Controller('sms')
export class SmsController {
  constructor(private readonly smsService: SmsService) {}

  @MessagePattern('otp_request')
  async requestOtp(@Payload() payload: OtpRequestDto) {
    await this.smsService.generateAndSendCode(payload.mobile);
    return {
      success: true,
      message: 'OTP sent successfully',
      expiresIn: 120,
    };
  }

  @MessagePattern('otp_verify')
  async verifyOtp(@Payload() payload: OtpVerifyDto) {
    const isValid = await this.smsService.verifyCode(payload.mobile, payload.code);
    
    if (!isValid) {
      return {
        success: false,
        message: 'Invalid or expired OTP',
      };
    }

    await this.smsService.deleteCodeFromRedis(payload.mobile);

    return {
      success: true,
      message: 'OTP verified successfully',
      mobile: payload.mobile,
    };
  }
}