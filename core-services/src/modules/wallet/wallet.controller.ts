import { Controller } from '@nestjs/common';
import { MessagePattern, Payload, RpcException } from '@nestjs/microservices';
import { WalletService } from './wallet.service';
import { CreateWalletDto } from './dto/create-wallet.dto';
import { WalletTransactionDto } from './dto/wallet-transaction.dto';
import { GetWalletDto } from './dto/get-wallet.dto';
import { ChargeWalletDto, ChargeWalletCallbackDto } from './dto/charge-wallet.dto';
import { TransactionType } from './enums/transaction-type.enum';

@Controller()
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  @MessagePattern('wallet_create')
  async createWallet(@Payload() dto: CreateWalletDto) {
    try {
      return await this.walletService.createWallet(dto);
    } catch (error: any) {
      throw new RpcException({
        status: error.status || 500,
        message: error.message || 'Internal server error',
        code: error.code || 'UNKNOWN_ERROR',
        details: error.details || undefined,
      });
    }
  }

  @MessagePattern('wallet_get')
  async getWallet(@Payload() dto: GetWalletDto) {
    try {
      return await this.walletService.getWalletByUserId(dto.userId);
    } catch (error: any) {
      throw new RpcException({
        status: error.status || 500,
        message: error.message || 'Internal server error',
        code: error.code || 'UNKNOWN_ERROR',
      });
    }
  }

  @MessagePattern('wallet_get_balance')
  async getBalance(@Payload() data: { userId: number }) {
    const wallet = await this.walletService.getWalletByUserId(data.userId);
    return { balance: wallet.balance };
  }

  @MessagePattern('wallet_withdraw')
  async withdraw(@Payload() data: { userId: number; amount: number }) {
      const wallet = await this.walletService.transaction({
        userId: data.userId,
        type: TransactionType.WITHDRAW,
        amount: data.amount,
      });
      return { balance: wallet.balance };
  }

  @MessagePattern('wallet_transaction')
  async transaction(@Payload() dto: WalletTransactionDto) {
    try {
      return await this.walletService.transaction(dto);
    } catch (error: any) {
      throw new RpcException({
        status: error.status || 500,
        message: error.message || 'Internal server error',
        code: error.code || 'UNKNOWN_ERROR',
      });
    }
  }

  @MessagePattern('wallet_history')
  async getHistory(@Payload() dto: GetWalletDto) {
    try {
      return await this.walletService.getTransactionHistory(dto.userId);
    } catch (error: any) {
            throw new RpcException({
        status: error.status || 500,
        message: error.message || 'Internal server error',
        code: error.code || 'UNKNOWN_ERROR',
      });
    }
  }

  @MessagePattern('wallet_deactivate')
  async deactivate(@Payload() dto: GetWalletDto) {
    try {
      return await this.walletService.deactivateWallet(dto.userId);
    } catch (error: any) {
      throw new RpcException({
        status: error.status || 500,
        message: error.message || 'Internal server error',
        code: error.code || 'UNKNOWN_ERROR',
      });
    }
  }

  @MessagePattern('wallet_activate')
  async activate(@Payload() dto: GetWalletDto) {
    try {
      return await this.walletService.activateWallet(dto.userId);
    } catch (error: any) {
      
      throw new RpcException({
        status: error.status || 500,
        message: error.message || 'Internal server error',
        code: error.code || 'UNKNOWN_ERROR',
      });
    }
  }

  @MessagePattern('wallet_charge')
  async chargeWallet(@Payload() dto: ChargeWalletDto) {
    try {
      return await this.walletService.chargeWallet(dto);
    } catch (error: any) {
           throw new RpcException({
        status: error.status || 500,
        message: error.message || 'Internal server error',
        code: error.code || 'UNKNOWN_ERROR',
        details: error.details || undefined,
      });
    }
  }

  @MessagePattern('wallet_charge_confirm')
  async confirmCharge(@Payload() dto: ChargeWalletCallbackDto) {
    try {
      return await this.walletService.confirmChargeWallet(dto);
    } catch (error: any) {
      throw new RpcException({
        status: error.status || 500,
        message: error.message || 'Internal server error',
        code: error.code || 'UNKNOWN_ERROR',
        details: error.details || undefined,
      });
    }
  }
}
