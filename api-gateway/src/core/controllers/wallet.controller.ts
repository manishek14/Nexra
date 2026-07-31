import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { CoreService } from '../core.service';
import { CreateWalletDto } from '../dto/wallet/create-wallet.dto';
import { WalletTransactionDto } from '../dto/wallet/wallet-transaction.dto';

@Controller('wallet')
export class WalletController {
  constructor(private readonly coreService: CoreService) {}

  @Post('create')
  async createWallet(@Body() dto: CreateWalletDto) {
    return this.coreService.send('wallet_create', dto);
  }

  @Get(':userId')
  async getWallet(@Param('userId', ParseIntPipe) userId: number) {
    return this.coreService.send('wallet_get', { userId });
  }

  @Post('transaction')
  async transaction(@Body() dto: WalletTransactionDto) {
    return this.coreService.send('wallet_transaction', dto);
  }

  @Get(':userId/history')
  async getHistory(@Param('userId', ParseIntPipe) userId: number) {
    return this.coreService.send('wallet_history', { userId });
  }

  @Patch(':userId/deactivate')
  async deactivate(@Param('userId', ParseIntPipe) userId: number) {
    return this.coreService.send('wallet_deactivate', { userId });
  }

  @Patch(':userId/activate')
  async activate(@Param('userId', ParseIntPipe) userId: number) {
    return this.coreService.send('wallet_activate', { userId });
  }
}