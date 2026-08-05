import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { CoreService } from '../core/core.service';
import { CreateInstallmentDto } from './dto/create-installment.dto';
import { PayInstallmentDto } from './dto/pay-installment.dto';
import { INSTALLMENT_SERVICE } from '../shared/constant/microservices-name';

interface PaymentPreview {
  id: number;
  amount: number;
  status: string;
}

@Controller('installments')
export class InstallmentController {
  constructor(
    @Inject(INSTALLMENT_SERVICE)
    private readonly installmentClient: ClientProxy,
    private readonly coreService: CoreService,
  ) {}

  @Post('requests')
  createRequest(@Body() dto: CreateInstallmentDto) {
    return this.installmentClient.send(
      { cmd: 'installment_create_request' },
      dto,
    );
  }

  @Get('users/:userId/plans')
  getUserPlans(@Param('userId') userId: string) {
    return this.installmentClient.send(
      { cmd: 'installment_get_user_plans' },
      { userId: +userId },
    );
  }

  @Get('plans/:id')
  getPlan(@Param('id') id: string) {
    return this.installmentClient.send(
      { cmd: 'installment_get_plan' },
      { id: +id },
    );
  }

  @Patch('plans/:id/approve')
  approvePlan(@Param('id') id: string) {
    return this.installmentClient.send(
      { cmd: 'installment_approve_plan' },
      { id: +id },
    );
  }

  @Patch('plans/:id/reject')
  rejectPlan(@Param('id') id: string) {
    return this.installmentClient.send(
      { cmd: 'installment_reject_plan' },
      { id: +id },
    );
  }

  @Post('payments/:id/pay')
  async payInstallment(
    @Param('id') id: string,
    @Body() dto: PayInstallmentDto,
  ) {
    const payment = await firstValueFrom(
      this.installmentClient.send<PaymentPreview>(
        { cmd: 'installment_get_payment' },
        { paymentId: +id, userId: dto.userId },
      ),
    );

    if (payment.status === 'PAID') {
      throw new BadRequestException('This installment is already paid');
    }

    const balance = await this.coreService.send(
      'wallet_get_balance',
      { userId: dto.userId },
    );

    const currentBalance =
      typeof balance === 'object' && balance !== null && 'balance' in balance
        ? Number((balance as { balance: number }).balance)
        : Number(balance ?? 0);

    if (currentBalance < payment.amount) {
      throw new BadRequestException('Insufficient balance');
    }

    try {
      await this.coreService.send('wallet_withdraw', {
        userId: dto.userId,
        amount: payment.amount,
      });
    } catch (err: unknown) {
      const message =
        err && typeof err === 'object' && 'message' in err
          ? String((err as { message: unknown }).message)
          : 'Insufficient balance';
      if (
        typeof message === 'string' &&
        message.toLowerCase().includes('insufficient')
      ) {
        throw new BadRequestException('Insufficient balance');
      }
      throw err;
    }

    return this.installmentClient.send(
      { cmd: 'installment_pay_installment' },
      { paymentId: +id, userId: dto.userId },
    );
  }
}
