import { Process, Processor } from '@nestjs/bull';
import { Job } from 'bull';
import axios from 'axios';
import { ConfigService } from '@nestjs/config';

@Processor('sms-queue')
export class SmsProcessor {
  private readonly apiKey: string;
  private readonly templateId: number;

  constructor(private configService: ConfigService) {
    this.apiKey = this.configService.get('SMS_IR_API_KEY');
    this.templateId = this.configService.get('SMS_TEMPLATEID_CODE');
  }

  @Process('send-sms')
  async smsHandler(job: Job<{ mobile: string; code: string }>) {
    const { mobile, code } = job.data;

    try {
      const response = await axios.post(
        'https://api.sms.ir/v1/send/verify',
        {
          mobile,
          templateId: this.templateId,
          parameters: [{ name: 'CODE', value: code }],
        },
        {
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            'x-api-key': this.apiKey,
          },
          timeout: 10000,
        },
      );

      if (response.data?.status === 1) {
        return { success: true, messageId: response.data?.data?.messageId };
      } else {
        throw new Error(response.data?.message || 'SMS sending failed');
      }
    } catch (error : any) {
      throw error;
    }
  }
}