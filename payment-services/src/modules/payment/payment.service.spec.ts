import { PaymentService } from './payment.service';
import { Repository } from 'typeorm';
import { Payment } from '../domain/payment.entity';
import { PaymentStatus } from '../domain/payment-status.enum';
import { PaymentProvider } from '../domain/payment-provider.enum';
import { ZibalPaymentAdapter } from '../infrastructure/zibal-payment.adapter';
import { MellatPaymentAdapter } from '../infrastructure/mellat-payment.adapter';
import { BadRequestException } from '@nestjs/common';

describe('PaymentService', () => {
  let service: PaymentService;
  let paymentRepo: jest.Mocked<Repository<Payment>>;
  let zibalAdapter: jest.Mocked<ZibalPaymentAdapter>;
  let mellatAdapter: jest.Mocked<MellatPaymentAdapter>;

  beforeEach(() => {
    paymentRepo = {
      findOne: jest.fn(),
      create: jest.fn((e: any) => e as Payment),
      save: jest.fn(async (e: any) => ({ id: 'pay-uuid-1', ...e }) as Payment),
    } as unknown as jest.Mocked<Repository<Payment>>;

    zibalAdapter = {
      requestPayment: jest.fn(),
      verifyPayment: jest.fn(),
      refundPayment: jest.fn(),
    } as unknown as jest.Mocked<ZibalPaymentAdapter>;

    mellatAdapter = {
      requestPayment: jest.fn(),
      verifyPayment: jest.fn(),
      refundPayment: jest.fn(),
    } as unknown as jest.Mocked<MellatPaymentAdapter>;

    service = new PaymentService(paymentRepo, zibalAdapter, mellatAdapter);
  });

  describe('requestPayment', () => {
    it('creates a PENDING payment and dispatches to Zibal adapter', async () => {
      const dto = {
        orderId: 12345,
        userId: 1,
        amount: 50000,
        provider: PaymentProvider.ZIBAL,
        description: 'Test payment',
      };

      paymentRepo.findOne.mockResolvedValue(null); // no existing
      zibalAdapter.requestPayment.mockResolvedValue({
        trackId: 999,
        refId: 'zibal-ref-1',
        paymentUrl: 'https://gateway.zibal.ir/start/999',
      } as any);

      const result = await service.requestPayment(dto as any);

      expect(paymentRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          orderId: 12345,
          userId: 1,
          amount: 50000,
          provider: PaymentProvider.ZIBAL,
          status: PaymentStatus.PENDING,
        }),
      );
      expect(zibalAdapter.requestPayment).toHaveBeenCalled();
      expect(result.provider).toBe(PaymentProvider.ZIBAL);
      expect(result.trackId).toBe(999);
      expect(result.paymentUrl).toBe('https://gateway.zibal.ir/start/999');
    });

    it('dispatches to Mellat adapter when provider is MELLAT', async () => {
      const dto = {
        orderId: 12345,
        userId: 1,
        amount: 50000,
        provider: PaymentProvider.MELLAT,
        mobile: '09123456789',
        nationalCode: '0012345678',
      };

      paymentRepo.findOne.mockResolvedValue(null);
      mellatAdapter.requestPayment.mockResolvedValue({
        refId: 'mellat-ref-1',
        paymentUrl: 'https://sandbox.banktest.ir/mellat/...',
      } as any);

      await service.requestPayment(dto as any);

      expect(mellatAdapter.requestPayment).toHaveBeenCalledWith(
        expect.objectContaining({
          mobile: '09123456789',
          nationalCode: '0012345678',
        }),
      );
      expect(zibalAdapter.requestPayment).not.toHaveBeenCalled();
    });

    it('throws BadRequestException for unsupported provider', async () => {
      const dto = {
        orderId: 1,
        userId: 1,
        amount: 100,
        provider: 'UNKNOWN' as any,
      };

      paymentRepo.findOne.mockResolvedValue(null);

      await expect(service.requestPayment(dto as any)).rejects.toThrow(BadRequestException);
    });

    it('regenerates orderId if collision occurs', async () => {
      const dto = {
        orderId: 12345,
        userId: 1,
        amount: 100,
        provider: PaymentProvider.ZIBAL,
      };

      // First findOne returns existing (collision), second returns null
      paymentRepo.findOne.mockResolvedValueOnce({ id: 'existing', orderId: 12345 } as any);
      paymentRepo.findOne.mockResolvedValueOnce(null);
      zibalAdapter.requestPayment.mockResolvedValue({
        trackId: 1,
        refId: 'r',
        paymentUrl: 'url',
      } as any);

      await service.requestPayment(dto as any);

      // Should have called findOne twice (once for original, once for regenerated)
      expect(paymentRepo.findOne).toHaveBeenCalledTimes(2);
    });

    it('auto-generates orderId when not provided in dto', async () => {
      const dto = {
        orderId: undefined,
        userId: 1,
        amount: 100,
        provider: PaymentProvider.ZIBAL,
      };

      paymentRepo.findOne.mockResolvedValue(null);
      zibalAdapter.requestPayment.mockResolvedValue({
        trackId: 1,
        refId: 'r',
        paymentUrl: 'url',
      } as any);

      const result = await service.requestPayment(dto as any);

      expect(result.orderId).toBeDefined();
      expect(typeof result.orderId).toBe('number');
    });
  });

  describe('verifyPayment', () => {
    it('marks payment as PAID when Zibal verification succeeds', async () => {
      const payment = {
        id: 'pay-1',
        orderId: 12345,
        trackId: 999,
        status: PaymentStatus.PENDING,
        provider: PaymentProvider.ZIBAL,
      } as any;
      paymentRepo.findOne.mockResolvedValue(payment);
      zibalAdapter.verifyPayment.mockResolvedValue({
        success: true,
        refNumber: 'ref-123',
      } as any);

      const result = await service.verifyPayment({
        trackId: 999,
        provider: PaymentProvider.ZIBAL,
      } as any);

      expect(payment.status).toBe(PaymentStatus.PAID);
      expect(payment.paidAt).toBeInstanceOf(Date);
      expect(payment.refNumber).toBe('ref-123');
      expect(result.success).toBe(true);
      expect(result.orderId).toBe(12345);
    });

    it('marks payment as FAILED when verification fails', async () => {
      const payment = {
        id: 'pay-1',
        orderId: 12345,
        status: PaymentStatus.PENDING,
        provider: PaymentProvider.ZIBAL,
      } as any;
      paymentRepo.findOne.mockResolvedValue(payment);
      zibalAdapter.verifyPayment.mockResolvedValue({
        success: false,
        message: 'Invalid trackId',
      } as any);

      await expect(
        service.verifyPayment({
          trackId: 999,
          provider: PaymentProvider.ZIBAL,
        } as any),
      ).rejects.toThrow(BadRequestException);

      expect(payment.status).toBe(PaymentStatus.FAILED);
    });

    it('returns idempotent success when payment is already PAID', async () => {
      const payment = {
        id: 'pay-1',
        status: PaymentStatus.PAID,
      } as any;
      paymentRepo.findOne.mockResolvedValue(payment);

      const result = await service.verifyPayment({
        orderId: 12345,
        provider: PaymentProvider.ZIBAL,
      } as any);

      expect(result.success).toBe(true);
      expect(result.message).toContain('قبلاً تایید شده');
      expect(zibalAdapter.verifyPayment).not.toHaveBeenCalled();
    });

    it('throws BadRequestException when payment not found', async () => {
      paymentRepo.findOne.mockResolvedValue(null);

      await expect(
        service.verifyPayment({
          orderId: 99999,
          provider: PaymentProvider.ZIBAL,
        } as any),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws BadRequestException when neither orderId nor trackId provided', async () => {
      await expect(
        service.verifyPayment({
          provider: PaymentProvider.ZIBAL,
        } as any),
      ).rejects.toThrow(BadRequestException);
    });

    it('requires saleOrderId and saleReferenceId for Mellat', async () => {
      const payment = {
        id: 'pay-1',
        orderId: 12345,
        status: PaymentStatus.PENDING,
        provider: PaymentProvider.MELLAT,
      } as any;
      paymentRepo.findOne.mockResolvedValue(payment);

      await expect(
        service.verifyPayment({
          orderId: 12345,
          provider: PaymentProvider.MELLAT,
          // missing saleOrderId and saleReferenceId
        } as any),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('refundPayment', () => {
    it('refunds a PAID Zibal payment successfully', async () => {
      const payment = {
        id: 'pay-1',
        orderId: 12345,
        trackId: 999,
        status: PaymentStatus.PAID,
        provider: PaymentProvider.ZIBAL,
      } as any;
      paymentRepo.findOne.mockResolvedValue(payment);
      zibalAdapter.refundPayment.mockResolvedValue({
        success: true,
        message: 'Refunded',
      } as any);

      const result = await service.refundPayment({
        orderId: 12345,
        trackId: 999,
        amount: 50000,
        provider: PaymentProvider.ZIBAL,
      } as any);

      expect(result.success).toBe(true);
      expect(payment.status).toBe(PaymentStatus.REFUNDED);
    });

    it('throws BadRequestException when payment is not PAID', async () => {
      const payment = {
        id: 'pay-1',
        orderId: 12345,
        status: PaymentStatus.PENDING,
        provider: PaymentProvider.ZIBAL,
      } as any;
      paymentRepo.findOne.mockResolvedValue(payment);

      await expect(
        service.refundPayment({
          orderId: 12345,
          trackId: 999,
          amount: 50000,
          provider: PaymentProvider.ZIBAL,
        } as any),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws BadRequestException when payment not found', async () => {
      paymentRepo.findOne.mockResolvedValue(null);

      await expect(
        service.refundPayment({
          orderId: 99999,
          amount: 50000,
          provider: PaymentProvider.ZIBAL,
        } as any),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws BadRequestException when trackId missing for Zibal refund', async () => {
      const payment = {
        id: 'pay-1',
        orderId: 12345,
        status: PaymentStatus.PAID,
        provider: PaymentProvider.ZIBAL,
      } as any;
      paymentRepo.findOne.mockResolvedValue(payment);

      await expect(
        service.refundPayment({
          orderId: 12345,
          // trackId missing
          amount: 50000,
          provider: PaymentProvider.ZIBAL,
        } as any),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
