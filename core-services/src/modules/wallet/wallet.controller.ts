import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { WalletService } from './wallet.service';
import { CreateWalletDto } from './dto/create-wallet.dto';
import { WalletTransactionDto } from './dto/wallet-transaction.dto';
import { GetWalletDto } from './dto/get-wallet.dto';

@Controller()
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  @MessagePattern('wallet_create')
  async createWallet(@Payload() dto: CreateWalletDto) {
    return this.walletService.createWallet(dto);
  }

  @MessagePattern('wallet_get')
  async getWallet(@Payload() dto: GetWalletDto) {
    return this.walletService.getWalletByUserId(dto.userId);
  }

  @MessagePattern('wallet_transaction')
  async transaction(@Payload() dto: WalletTransactionDto) {
    return this.walletService.transaction(dto);
  }

  @MessagePattern('wallet_history')
  async getHistory(@Payload() dto: GetWalletDto) {
    return this.walletService.getTransactionHistory(dto.userId);
  }

  @MessagePattern('wallet_deactivate')
  async deactivate(@Payload() dto: GetWalletDto) {
    return this.walletService.deactivateWallet(dto.userId);
  }

  @MessagePattern('wallet_activate')
  async activate(@Payload() dto: GetWalletDto) {
    return this.walletService.activateWallet(dto.userId);
  }
}