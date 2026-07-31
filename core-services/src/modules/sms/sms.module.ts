import { Module } from '@nestjs/common';
import { SmsService } from './sms.service';
import { BullModule } from '@nestjs/bull';
import { SendSmsListener } from './listners/sendSms.listner';
import { RedisModule } from '@/config/redis/redis.module';
import { SmsProcessor } from './sms-processor/sendSms.processor';

@Module({
  imports : [
    BullModule.registerQueue({ name : "sms-queue" }),
    RedisModule
  ],
  providers: [SmsService, SendSmsListener, SmsProcessor],
  exports: [SmsService],
})
export class SmsModule {}
