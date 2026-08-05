import { Test, TestingModule } from '@nestjs/testing';
import { INestMicroservice } from '@nestjs/common';
import { ClientsModule, Transport, ClientProxy } from '@nestjs/microservices';
import { lastValueFrom, of } from 'rxjs';
import { WalletController } from './wallet.controller';
import { WalletService } from './wallet.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Wallet } from './entities/wallet.entity';
import { Transaction } from './entities/transaction.entity';
import { User } from '../users/entities/user.entity';
import { DataSource } from 'typeorm';
import { TransactionType } from './enums/transaction-type.enum';

describe('WalletController (TCP message patterns)', () => {
  let app: INestMicroservice;
  let client: ClientProxy;
  let walletService: jest.Mocked<WalletService>;

  beforeAll(async () => {
    walletService = {
      createWallet: jest.fn().mockResolvedValue({ id: 1, balance: 0, isActive: true }),
      getWalletByUserId: jest.fn().mockResolvedValue({ id: 1, balance: 50000, isActive: true }),
      transaction: jest.fn().mockResolvedValue({ id: 1, balance: 40000 }),
      getTransactionHistory: jest.fn().mockResolvedValue([
        { id: 1, type: TransactionType.DEPOSIT, amount: 50000, balanceAfter: 50000 },
      ]),
      deactivateWallet: jest.fn().mockResolvedValue({ id: 1, isActive: false }),
      activateWallet: jest.fn().mockResolvedValue({ id: 1, isActive: true }),
      chargeWallet: jest.fn().mockResolvedValue({
        paymentId: 'pay-1',
        paymentUrl: 'https://gateway.zibal.ir/start/123',
        orderId: 12345,
      }),
      confirmChargeWallet: jest.fn().mockResolvedValue({
        success: true,
        message: 'کیف پول با موفقیت شارژ شد',
      }),
    } as unknown as jest.Mocked<WalletService>;

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ClientsModule.register([{ name: 'WALLET_TEST_CLIENT', transport: Transport.TCP }]),
      ],
      providers: [
        { provide: WalletService, useValue: walletService },
        { provide: getRepositoryToken(Wallet), useValue: {} },
        { provide: getRepositoryToken(Transaction), useValue: {} },
        { provide: getRepositoryToken(User), useValue: {} },
        { provide: DataSource, useValue: {} },
        { provide: 'PAYMENT_SERVICE', useValue: { send: jest.fn() } },
      ],
      controllers: [WalletController],
    }).compile();

    app = moduleFixture.createNestMicroservice({ transport: Transport.TCP });
    await app.listen();
    client = app.get('WALLET_TEST_CLIENT');
    await app.connectTransportListener(client as any);
  });

  afterAll(async () => {
    await app.close();
  });

  it('handles wallet_create pattern', async () => {
    const dto = { userId: 1, initialBalance: 0 };
    const result = await lastValueFrom(client.send('wallet_create', dto));

    expect(walletService.createWallet).toHaveBeenCalledWith(dto);
    expect(result.id).toBe(1);
  });

  it('handles wallet_get pattern', async () => {
    const result = await lastValueFrom(client.send('wallet_get', { userId: 1 }));

    expect(walletService.getWalletByUserId).toHaveBeenCalledWith(1);
    expect(result.balance).toBe(50000);
  });

  it('handles wallet_transaction pattern', async () => {
    const dto = { userId: 1, type: TransactionType.WITHDRAW, amount: 10000 };
    const result = await lastValueFrom(client.send('wallet_transaction', dto));

    expect(walletService.transaction).toHaveBeenCalledWith(dto);
    expect(result.balance).toBe(40000);
  });

  it('handles wallet_history pattern', async () => {
    const result = await lastValueFrom(client.send('wallet_history', { userId: 1 }));

    expect(walletService.getTransactionHistory).toHaveBeenCalledWith(1);
    expect(result).toHaveLength(1);
    expect(result[0].type).toBe(TransactionType.DEPOSIT);
  });

  it('handles wallet_deactivate pattern', async () => {
    const result = await lastValueFrom(client.send('wallet_deactivate', { userId: 1 }));

    expect(walletService.deactivateWallet).toHaveBeenCalledWith(1);
    expect(result.isActive).toBe(false);
  });

  it('handles wallet_activate pattern', async () => {
    const result = await lastValueFrom(client.send('wallet_activate', { userId: 1 }));

    expect(walletService.activateWallet).toHaveBeenCalledWith(1);
    expect(result.isActive).toBe(true);
  });

  it('handles wallet_charge pattern', async () => {
    const dto = { userId: 1, amount: 50000, provider: 'ZIBAL' };
    const result = await lastValueFrom(client.send('wallet_charge', dto));

    expect(walletService.chargeWallet).toHaveBeenCalledWith(dto);
    expect(result.paymentUrl).toContain('zibal.ir');
  });

  it('handles wallet_charge_confirm pattern', async () => {
    const dto = { paymentId: 'pay-1', orderId: 12345, userId: 1, amount: 50000 };
    const result = await lastValueFrom(client.send('wallet_charge_confirm', dto));

    expect(walletService.confirmChargeWallet).toHaveBeenCalledWith(dto);
    expect(result.success).toBe(true);
  });
});
