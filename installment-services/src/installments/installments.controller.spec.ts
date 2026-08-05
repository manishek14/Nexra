import { Test, TestingModule } from '@nestjs/testing';
import { INestMicroservice } from '@nestjs/common';
import { ClientsModule, Transport, ClientProxy } from '@nestjs/microservices';
import { lastValueFrom } from 'rxjs';
import { InstallmentsController } from './installments.controller';
import { InstallmentsService } from './installments.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { InstallmentPlan } from '../entities/installment-plan.entity';
import { InstallmentPayment } from '../entities/installment-payment.entity';

describe('InstallmentsController (TCP message patterns)', () => {
  let app: INestMicroservice;
  let client: ClientProxy;
  let service: jest.Mocked<InstallmentsService>;

  beforeAll(async () => {
    service = {
      createRequest: jest.fn().mockResolvedValue({
        id: 1, userId: 1, productName: 'iPhone', totalAmount: 6000,
        months: 6, monthlyAmount: 1000, status: 'PENDING',
      }),
      findPlansByUserId: jest.fn().mockResolvedValue([
        { id: 1, status: 'ACTIVE', payments: [] },
      ]),
      findPlanById: jest.fn().mockResolvedValue({
        id: 1, status: 'ACTIVE', payments: [{ id: 1 }, { id: 2 }],
      }),
      approvePlan: jest.fn().mockResolvedValue({
        id: 1, status: 'ACTIVE', payments: [{ id: 1 }, { id: 2 }, { id: 3 }],
      }),
      rejectPlan: jest.fn().mockResolvedValue({ id: 1, status: 'REJECTED' }),
      getPayment: jest.fn().mockResolvedValue({
        id: 1, planId: 1, userId: 1, installmentNumber: 1, amount: 1000, status: 'UNPAID',
      }),
      payInstallment: jest.fn().mockResolvedValue({
        payment: { id: 1, status: 'PAID' },
        planStatus: 'ACTIVE',
        remainingUnpaid: 2,
      }),
    } as unknown as jest.Mocked<InstallmentsService>;

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ClientsModule.register([{ name: 'INSTALLMENT_TEST_CLIENT', transport: Transport.TCP }]),
      ],
      providers: [
        { provide: InstallmentsService, useValue: service },
        { provide: getRepositoryToken(InstallmentPlan), useValue: {} },
        { provide: getRepositoryToken(InstallmentPayment), useValue: {} },
      ],
      controllers: [InstallmentsController],
    }).compile();

    app = moduleFixture.createNestMicroservice({ transport: Transport.TCP });
    await app.listen();
    client = app.get('INSTALLMENT_TEST_CLIENT');
    await app.connectTransportListener(client as any);
  });

  afterAll(async () => {
    await app.close();
  });

  it('handles installment_create_request pattern', async () => {
    const dto = { userId: 1, productName: 'iPhone', totalAmount: 6000, months: 6 };
    const result = await lastValueFrom(
      client.send('installment_create_request', dto),
    );

    expect(service.createRequest).toHaveBeenCalledWith(dto);
    expect(result.id).toBe(1);
    expect(result.status).toBe('PENDING');
  });

  it('handles installment_get_user_plans pattern', async () => {
    const result = await lastValueFrom(
      client.send('installment_get_user_plans', { userId: 1 }),
    );

    expect(service.findPlansByUserId).toHaveBeenCalledWith(1);
    expect(result).toHaveLength(1);
    expect(result[0].status).toBe('ACTIVE');
  });

  it('handles installment_get_plan pattern', async () => {
    const result = await lastValueFrom(
      client.send('installment_get_plan', { id: 1 }),
    );

    expect(service.findPlanById).toHaveBeenCalledWith(1);
    expect(result.id).toBe(1);
    expect(result.payments).toHaveLength(2);
  });

  it('handles installment_approve_plan pattern', async () => {
    const result = await lastValueFrom(
      client.send('installment_approve_plan', { id: 1 }),
    );

    expect(service.approvePlan).toHaveBeenCalledWith(1);
    expect(result.status).toBe('ACTIVE');
    expect(result.payments).toHaveLength(3);
  });

  it('handles installment_reject_plan pattern', async () => {
    const result = await lastValueFrom(
      client.send('installment_reject_plan', { id: 1 }),
    );

    expect(service.rejectPlan).toHaveBeenCalledWith(1);
    expect(result.status).toBe('REJECTED');
  });

  it('handles installment_get_payment pattern', async () => {
    const result = await lastValueFrom(
      client.send('installment_get_payment', { paymentId: 1, userId: 1 }),
    );

    expect(service.getPayment).toHaveBeenCalledWith(1, 1);
    expect(result.installmentNumber).toBe(1);
  });

  it('handles installment_pay_installment pattern', async () => {
    const result = await lastValueFrom(
      client.send('installment_pay_installment', { paymentId: 1, userId: 1 }),
    );

    expect(service.payInstallment).toHaveBeenCalledWith(1, 1);
    expect(result.payment.status).toBe('PAID');
    expect(result.remainingUnpaid).toBe(2);
  });
});
