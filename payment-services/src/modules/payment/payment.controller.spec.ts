import { Test, TestingModule } from '@nestjs/testing';
import { INestMicroservice } from '@nestjs/common';
import { ClientsModule, Transport, ClientProxy } from '@nestjs/microservices';
import { lastValueFrom } from 'rxjs';
import { PaymentController } from './payment.controller';
import { PaymentService } from './payment.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Payment } from '../domain/payment.entity';
import { ZibalPaymentAdapter } from '../infrastructure/zibal-payment.adapter';
import { MellatPaymentAdapter } from '../infrastructure/mellat-payment.adapter';
import { PaymentProvider } from '../domain/payment-provider.enum';

describe('PaymentController (TCP message patterns)', () => {
  let app: INestMicroservice;
  let client: ClientProxy;
  let service: jest.Mocked<PaymentService>;

  beforeAll(async () => {
    service = {
      requestPayment: jest.fn().mockResolvedValue({
        paymentId: 'pay-uuid-1',
        trackId: 999,
        refId: 'zibal-ref-1',
        paymentUrl: 'https://gateway.zibal.ir/start/999',
        provider: PaymentProvider.ZIBAL,
        orderId: 12345,
      }),
      verifyPayment: jest.fn().mockResolvedValue({
        success: true,
        paymentId: 'pay-uuid-1',
        orderId: 12345,
        refNumber: 'ref-123',
      }),
      refundPayment: jest.fn().mockResolvedValue({
        success: true,
        message: 'Refunded successfully',
      }),
    } as unknown as jest.Mocked<PaymentService>;

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ClientsModule.register([{ name: 'PAYMENT_TEST_CLIENT', transport: Transport.TCP }]),
      ],
      providers: [
        { provide: PaymentService, useValue: service },
        { provide: getRepositoryToken(Payment), useValue: {} },
        { provide: ZibalPaymentAdapter, useValue: {} },
        { provide: MellatPaymentAdapter, useValue: {} },
      ],
      controllers: [PaymentController],
    }).compile();

    app = moduleFixture.createNestMicroservice({ transport: Transport.TCP });
    await app.listen();
    client = app.get('PAYMENT_TEST_CLIENT');
    await app.connectTransportListener(client as any);
  });

  afterAll(async () => {
    await app.close();
  });

  it('handles payment_create pattern', async () => {
    const dto = {
      orderId: 12345,
      userId: 1,
      amount: 50000,
      provider: PaymentProvider.ZIBAL,
      description: 'Test payment',
    };
    const result = await lastValueFrom(client.send('payment_create', dto));

    expect(service.requestPayment).toHaveBeenCalledWith(dto);
    expect(result.paymentId).toBe('pay-uuid-1');
    expect(result.paymentUrl).toContain('zibal.ir');
  });

  it('handles payment_verify pattern', async () => {
    const dto = {
      trackId: 999,
      provider: PaymentProvider.ZIBAL,
    };
    const result = await lastValueFrom(client.send('payment_verify', dto));

    expect(service.verifyPayment).toHaveBeenCalledWith(dto);
    expect(result.success).toBe(true);
    expect(result.refNumber).toBe('ref-123');
  });

  it('handles payment_refund pattern', async () => {
    const dto = {
      orderId: 12345,
      trackId: 999,
      amount: 50000,
      provider: PaymentProvider.ZIBAL,
    };
    const result = await lastValueFrom(client.send('payment_refund', dto));

    expect(service.refundPayment).toHaveBeenCalledWith(dto);
    expect(result.success).toBe(true);
  });

  it('forwards Mellat verify calls with saleOrderId/saleReferenceId', async () => {
    const dto = {
      orderId: 12345,
      saleOrderId: 12345,
      saleReferenceId: 987654,
      refId: 'mellat-ref-1',
      provider: PaymentProvider.MELLAT,
    };
    await lastValueFrom(client.send('payment_verify', dto));

    expect(service.verifyPayment).toHaveBeenCalledWith(dto);
  });
});
