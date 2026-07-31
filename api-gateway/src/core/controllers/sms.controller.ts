import { Body, Controller, Post, HttpCode, HttpStatus } from '@nestjs/common';
import { CoreService } from '../core.service';
import { Public } from '../decorators/IsPublic.decorator';
import { OtpRequestDto } from '../dto/otp/otp-request.dto';
import { OtpVerifyDto } from '../dto/otp/otp-verify.dto';

@Controller('otp')
export class SmsController {
  constructor(private readonly coreService: CoreService) {}

  @Post('send')
  @Public()
  @HttpCode(HttpStatus.OK)
  async sendOtp(@Body() dto: OtpRequestDto) {
    return this.coreService.send('otp_request', dto);
  }

  @Post('verify')
  @Public()
  @HttpCode(HttpStatus.OK)
  async verifyOtp(@Body() dto: OtpVerifyDto) {
    return this.coreService.send('otp_verify', dto);
  }
}