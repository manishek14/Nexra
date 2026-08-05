import { InstallmentsService } from './installments.service';
import { Repository } from 'typeorm';
import { InstallmentPlan } from '../entities/installment-plan.entity';
import { InstallmentPayment } from '../entities/installment-payment.entity';
import { CreateInstallmentDto } from './dto/create-installment.dto';
import { NotFoundException, BadRequestException } from '@nestjs/common';

describe('InstallmentsService', () => {
  let service: InstallmentsService;
  let planRepo: jest.Mocked<Repository<InstallmentPlan>>;
  let paymentRepo: jest.Mocked<Repository<InstallmentPayment>>;

  beforeEach(() => {
    planRepo = {
      findOne: jest.fn(),
      find: jest.fn(),
      create: jest.fn((e: any) => e as InstallmentPlan),
      save: jest.fn(async (e: any) => ({ id: 1, ...e }) as InstallmentPlan),
      count: jest.fn(),
    } as unknown as jest.Mocked<Repository<InstallmentPlan>>;

    paymentRepo = {
      findOne: jest.fn(),
      create: jest.fn((e: any) => e as InstallmentPayment),
      save: jest.fn(async (e: any) => e),
      count: jest.fn(),
    } as unknown as jest.Mocked<Repository<InstallmentPayment>>;

    service = new InstallmentsService(planRepo, paymentRepo);
  });

  describe('createRequest', () => {
    it('creates a PENDING plan with computed monthlyAmount', async () => {
      const dto: CreateInstallmentDto = {
        userId: 1,
        productName: 'iPhone 15',
        totalAmount: 6000,
        months: 6,
      };

      const result = await service.createRequest(dto);

      expect(planRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 1,
          productName: 'iPhone 15',
          totalAmount: 6000,
          months: 6,
          monthlyAmount: 1000,
          status: 'PENDING',
          approvedAt: null,
        }),
      );
      expect(result.id).toBe(1);
    });

    it('rounds monthlyAmount to 2 decimal places', async () => {
      const dto: CreateInstallmentDto = {
        userId: 1,
        productName: 'Item',
        totalAmount: 100,
        months: 3, // 100/3 = 33.333...
      };

      await service.createRequest(dto);

      const created = planRepo.create.mock.calls[0][0] as InstallmentPlan;
      expect(created.monthlyAmount).toBe(33.33);
    });
  });

  describe('approvePlan', () => {
    it('generates N installment payments and sets status to ACTIVE', async () => {
      const plan = {
        id: 1,
        userId: 1,
        productName: 'Item',
        totalAmount: 600,
        months: 3,
        monthlyAmount: 200,
        status: 'PENDING',
        approvedAt: null,
      } as any;
      planRepo.findOne.mockResolvedValue(plan);
      planRepo.save.mockImplementation(async (e) => e);
      paymentRepo.save.mockResolvedValue([] as any);

      // Mock findPlanById to return plan with payments sorted
      planRepo.findOne.mockResolvedValueOnce(plan); // first call (in approvePlan)
      planRepo.findOne.mockResolvedValueOnce(plan); // second call (after save, in findPlanById)

      await service.approvePlan(1);

      // Should create 3 InstallmentPayment entities
      expect(paymentRepo.create).toHaveBeenCalledTimes(3);
      expect(paymentRepo.save).toHaveBeenCalled();
      const savedPlan = planRepo.save.mock.calls[0][0] as InstallmentPlan;
      expect(savedPlan.status).toBe('ACTIVE');
      expect(savedPlan.approvedAt).toBeInstanceOf(Date);
    });

    it('last installment absorbs rounding residual so total matches exactly', async () => {
      // totalAmount=100, months=3 → monthlyAmount=33.33
      // 3 * 33.33 = 99.99 (off by 0.01)
      // So the last payment should be 100 - 33.33 - 33.33 = 33.34
      const plan = {
        id: 1,
        totalAmount: 100,
        months: 3,
        monthlyAmount: 33.33,
        status: 'PENDING',
      } as any;
      planRepo.findOne.mockResolvedValue(plan);
      planRepo.save.mockImplementation(async (e) => e);
      paymentRepo.save.mockResolvedValue([] as any);

      await service.approvePlan(1);

      const lastPayment = paymentRepo.create.mock.calls[2][0] as InstallmentPayment;
      expect(lastPayment.installmentNumber).toBe(3);
      expect(lastPayment.amount).toBeCloseTo(33.34, 2); // 100 - 33.33 - 33.33
    });

    it('throws BadRequestException when plan is not PENDING', async () => {
      const plan = { id: 1, status: 'ACTIVE' } as any;
      planRepo.findOne.mockResolvedValue(plan);

      await expect(service.approvePlan(1)).rejects.toThrow(BadRequestException);
    });

    it('sets due dates incrementally (month 1, 2, 3, ...)', async () => {
      const plan = {
        id: 1,
        totalAmount: 300,
        months: 3,
        monthlyAmount: 100,
        status: 'PENDING',
      } as any;
      planRepo.findOne.mockResolvedValue(plan);
      planRepo.save.mockImplementation(async (e) => e);
      paymentRepo.save.mockResolvedValue([] as any);

      await service.approvePlan(1);

      const p1 = paymentRepo.create.mock.calls[0][0] as InstallmentPayment;
      const p2 = paymentRepo.create.mock.calls[1][0] as InstallmentPayment;
      const p3 = paymentRepo.create.mock.calls[2][0] as InstallmentPayment;

      expect(p1.installmentNumber).toBe(1);
      expect(p2.installmentNumber).toBe(2);
      expect(p3.installmentNumber).toBe(3);
      // Due dates should be in the future, roughly 1, 2, 3 months from now
      expect(p1.dueDate).toBeInstanceOf(Date);
      expect(p2.dueDate.getTime()).toBeGreaterThan(p1.dueDate.getTime());
      expect(p3.dueDate.getTime()).toBeGreaterThan(p2.dueDate.getTime());
    });
  });

  describe('rejectPlan', () => {
    it('sets plan status to REJECTED', async () => {
      const plan = { id: 1, status: 'PENDING' } as any;
      planRepo.findOne.mockResolvedValue(plan);
      planRepo.save.mockImplementation(async (e) => e);

      const result = await service.rejectPlan(1);

      expect(result.status).toBe('REJECTED');
    });

    it('throws BadRequestException when plan is not PENDING', async () => {
      const plan = { id: 1, status: 'ACTIVE' } as any;
      planRepo.findOne.mockResolvedValue(plan);

      await expect(service.rejectPlan(1)).rejects.toThrow(BadRequestException);
    });
  });

  describe('getPayment', () => {
    it('returns payment preview when valid', async () => {
      const payment = {
        id: 50,
        planId: 1,
        installmentNumber: 2,
        amount: 200,
        status: 'UNPAID',
        dueDate: new Date(),
        plan: { id: 1, userId: 1, productName: 'Item', status: 'ACTIVE' },
      } as any;
      paymentRepo.findOne.mockResolvedValue(payment);

      const result = await service.getPayment(50, 1);

      expect(result.id).toBe(50);
      expect(result.userId).toBe(1);
      expect(result.productName).toBe('Item');
      expect(result.installmentNumber).toBe(2);
    });

    it('throws NotFoundException when payment does not exist', async () => {
      paymentRepo.findOne.mockResolvedValue(null);

      await expect(service.getPayment(999, 1)).rejects.toThrow(NotFoundException);
    });

    it('throws BadRequestException when payment does not belong to user', async () => {
      const payment = {
        id: 50,
        plan: { userId: 2 }, // different user
      } as any;
      paymentRepo.findOne.mockResolvedValue(payment);

      await expect(service.getPayment(50, 1)).rejects.toThrow(BadRequestException);
    });

    it('throws BadRequestException when plan is not ACTIVE', async () => {
      const payment = {
        id: 50,
        plan: { userId: 1, status: 'PENDING' },
      } as any;
      paymentRepo.findOne.mockResolvedValue(payment);

      await expect(service.getPayment(50, 1)).rejects.toThrow(BadRequestException);
    });
  });

  describe('payInstallment', () => {
    it('marks payment as PAID and returns remaining count', async () => {
      const payment = {
        id: 50,
        status: 'UNPAID',
        planId: 1,
        plan: { id: 1, userId: 1, status: 'ACTIVE' },
      } as any;
      paymentRepo.findOne.mockResolvedValue(payment);
      paymentRepo.save.mockImplementation(async (e) => e);
      paymentRepo.count.mockResolvedValue(2); // 2 remaining

      const result = await service.payInstallment(50, 1);

      expect(payment.status).toBe('PAID');
      expect(payment.paidAt).toBeInstanceOf(Date);
      expect(result.payment).toBe(payment);
      expect(result.remainingUnpaid).toBe(2);
      expect(result.planStatus).toBe('ACTIVE');
    });

    it('marks plan as COMPLETED when last installment is paid', async () => {
      const plan = { id: 1, userId: 1, status: 'ACTIVE' };
      const payment = {
        id: 50,
        status: 'UNPAID',
        planId: 1,
        plan,
      } as any;
      paymentRepo.findOne.mockResolvedValue(payment);
      paymentRepo.save.mockImplementation(async (e) => e);
      paymentRepo.count.mockResolvedValue(0); // no more unpaid
      planRepo.save.mockImplementation(async (e) => e);

      const result = await service.payInstallment(50, 1);

      expect(plan.status).toBe('COMPLETED');
      expect(result.planStatus).toBe('COMPLETED');
      expect(planRepo.save).toHaveBeenCalledWith(plan);
    });

    it('throws BadRequestException when installment is already PAID', async () => {
      const payment = {
        id: 50,
        status: 'PAID',
        plan: { userId: 1, status: 'ACTIVE' },
      } as any;
      paymentRepo.findOne.mockResolvedValue(payment);

      await expect(service.payInstallment(50, 1)).rejects.toThrow(BadRequestException);
    });

    it('throws NotFoundException when payment does not exist', async () => {
      paymentRepo.findOne.mockResolvedValue(null);

      await expect(service.payInstallment(999, 1)).rejects.toThrow(NotFoundException);
    });
  });
});
