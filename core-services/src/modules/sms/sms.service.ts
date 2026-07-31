import { InjectQueue } from '@nestjs/bull';
import { Injectable } from '@nestjs/common';
import { Queue } from 'bull';
import * as crypto from 'crypto';
import { RedisService } from '../../config/redis/redis.service';

@Injectable()
export class SmsService {
  constructor(
    @InjectQueue('sms-queue') private smsQueue: Queue,
    private redisService: RedisService,
  ) {}

  async sendMultisms(mobile: string[], code: string): Promise<void> {
    const jobs = mobile.map((singleMobile, index) => ({
      name: 'send-sms',
      data: { mobile: singleMobile, code },
      opts: {
        attempts: 5,
        backoff: 5000,
        delay: (index + 1) * 5000,
        removeOnComplete: true,
        removeOnFail: false,
      },
    }));

    await this.smsQueue.addBulk(jobs);
  }

  async generateAndSendCode(mobile: string,expiryTime: number = 120,length: number = 6)
  : Promise<string> {
    const code = this.generateRandomCode(length);

    const redisKey = `sms_code:${mobile}`;
    await this.redisService.set(redisKey, code, expiryTime);

    await this.sendMultisms([mobile], code);

    return code;
  }

  private generateRandomCode(length: number = 6): string {
    const bytes = crypto.randomBytes(Math.ceil(length / 2));
    const max = Math.pow(10, length);
    const min = Math.pow(10, length - 1);
    const randomNumber = (parseInt(bytes.toString('hex'), 16) % (max - min)) + min;
    return String(randomNumber).padStart(length, '0');
  }

  
  async getCodeFromRedis(mobile: string): Promise<string | null> {
    const redisKey = `sms_code:${mobile}`;
    return await this.redisService.get(redisKey);
  }

 
  async deleteCodeFromRedis(mobile: string): Promise<void> {
    const redisKey = `sms_code:${mobile}`;
    await this.redisService.del(redisKey);
  }

  async verifyCode(mobile: string, code: string): Promise<boolean> {
    const savedCode = await this.getCodeFromRedis(mobile);
    if (!savedCode) return false;
    return savedCode === code;
  }
}