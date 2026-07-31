import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Wallet } from './entities/wallet.entity';
import { Transaction } from './entities/transaction.entity';
import { User } from '../users/entities/user.entity';
import { CreateWalletDto } from './dto/create-wallet.dto';
import { WalletTransactionDto } from './dto/wallet-transaction.dto';
import { TransactionType } from './enums/transaction-type.enum';
import { RpcException } from '@nestjs/microservices';

@Injectable()
export class WalletService {
  constructor(
    @InjectRepository(Wallet)
    private walletRepository: Repository<Wallet>,
    @InjectRepository(Transaction)
    private transactionRepository: Repository<Transaction>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private dataSource: DataSource,
  ) {}

  async createWallet(dto: CreateWalletDto): Promise<Wallet> {
    console.log("in wallet");
    
    try {
        const user = await this.userRepository.findOne({
      where: { id: dto.userId },
    });

    if (!user) {
      throw new NotFoundException(`کاربر با شناسه ${dto.userId} پیدا نشد`);
    }

    const existingWallet = await this.walletRepository.findOne({
      where: { user: { id: dto.userId } },
    });

    if (existingWallet) {
      throw new ConflictException('این کاربر قبلاً کیف پول دارد');
    }

    const wallet = this.walletRepository.create({
      user,
      balance: dto.initialBalance || 0,
      isActive: true,
    });

    return this.walletRepository.save(wallet);
    } catch (error : any) {
         throw new RpcException({
      status: error.status || 500,
      message: error.message || 'Internal server error',
      code: error.code || 'UNKNOWN_ERROR',
      stack: error.stack, 
      errors: error.errors || undefined,
      details: error.details || undefined,
    });
    }
  }

  async getWalletByUserId(userId: number): Promise<Wallet> {
    const wallet = await this.walletRepository.findOne({
      where: { user: { id: userId } },
    });

    if (!wallet) {
      throw new NotFoundException(`کیف پول کاربر با شناسه ${userId} پیدا نشد`);
    }

    return wallet;
  }

  async transaction(dto: WalletTransactionDto): Promise<Wallet> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const walletRepo = queryRunner.manager.getRepository(Wallet);
      const transactionRepo = queryRunner.manager.getRepository(Transaction);

      const wallet = await walletRepo
        .createQueryBuilder('wallet')
        .setLock('pessimistic_write')
        .where('wallet.userId = :userId', { userId: dto.userId })
        .getOne();

      if (!wallet) {
        throw new NotFoundException(`کیف پول کاربر با شناسه ${dto.userId} پیدا نشد`);
      }

      if (!wallet.isActive) {
        throw new BadRequestException('کیف پول غیرفعال است');
      }

      let newBalance = wallet.balance;

      if (dto.type === TransactionType.DEPOSIT) {
        newBalance += dto.amount;
      }

      else if (dto.type === TransactionType.WITHDRAW) {
        if (wallet.balance < dto.amount) {
          throw new BadRequestException('موجودی کافی نیست');
        }
        newBalance -= dto.amount;
      }

      else if (dto.type === TransactionType.TRANSFER) {
        if (!dto.targetUserId) {
          throw new BadRequestException('شناسه کاربر مقصد برای انتقال الزامی است');
        }

        if (dto.targetUserId === dto.userId) {
          throw new BadRequestException('نمی‌توانید به خودتان انتقال دهید');
        }

        if (wallet.balance < dto.amount) {
          throw new BadRequestException('موجودی کافی نیست');
        }

        const targetWallet = await walletRepo
          .createQueryBuilder('wallet')
          .setLock('pessimistic_write')
          .where('wallet.userId = :userId', { userId: dto.targetUserId })
          .getOne();

        if (!targetWallet) {
          throw new NotFoundException(`کیف پول کاربر مقصد با شناسه ${dto.targetUserId} پیدا نشد`);
        }

        if (!targetWallet.isActive) {
          throw new BadRequestException('کیف پول مقصد غیرفعال است');
        }

        newBalance -= dto.amount;

        targetWallet.balance += dto.amount;
        await walletRepo.save(targetWallet);

        const targetTransaction = transactionRepo.create({
          wallet: targetWallet,
          type: TransactionType.DEPOSIT,
          amount: dto.amount,
          balanceAfter: targetWallet.balance,
          description: `انتقال از کاربر ${dto.userId}`,
          referenceId: `transfer_${Date.now()}`,
        });
        await transactionRepo.save(targetTransaction);
      }

      wallet.balance = newBalance;
      wallet.version += 1; 
      await walletRepo.save(wallet);

      const transaction = transactionRepo.create({
        wallet,
        type: dto.type,
        amount: dto.amount,
        balanceAfter: newBalance,
        description: dto.description || null,
        referenceId: dto.targetUserId ? `transfer_to_${dto.targetUserId}` : null,
      });
      await transactionRepo.save(transaction);

      await queryRunner.commitTransaction();
      return wallet;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async getTransactionHistory(userId: number): Promise<Transaction[]> {
    const wallet = await this.getWalletByUserId(userId);

    return this.transactionRepository.find({
      where: { wallet: { id: wallet.id } },
      order: { createdAt: 'DESC' },
    });
  }

  async deactivateWallet(userId: number): Promise<Wallet> {
    const wallet = await this.getWalletByUserId(userId);

    if (!wallet.isActive) {
      throw new BadRequestException('کیف پول قبلاً غیرفعال است');
    }

    wallet.isActive = false;
    return this.walletRepository.save(wallet);
  }

  async activateWallet(userId: number): Promise<Wallet> {
    const wallet = await this.getWalletByUserId(userId);

    if (wallet.isActive) {
      throw new BadRequestException('کیف پول قبلاً فعال است');
    }

    wallet.isActive = true;
    return this.walletRepository.save(wallet);
  }
}