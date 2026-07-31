import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';

@Injectable()
export class SendSmsListener {
  private readonly logger = new Logger(SendSmsListener.name);

  @OnEvent('send.sms')
  handleSendSmsListener(payload: { message: string; mobile: string }): {
    success: boolean;
    message: string;
    data: { mobile: string; message: string };
  } {
    const { message, mobile } = payload;

    this.logger.log(`send sms : ${payload.message} to ${payload.mobile}`);

    return {
      success: true,
      message: 'SMS sent successfully',
      data: {
        mobile,
        message,
      },
    };
  }
}