import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { PaymentStatus } from '../common/installment-status.type';
import { InstallmentPlan } from './installment-plan.entity';

/** هر قسط داخل دفترچه */
@Entity('installment_payments')
export class InstallmentPayment {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'int' })
  planId: number;

  /** شماره قسط: ۱، ۲، ۳، ... */
  @Column({ type: 'int' })
  installmentNumber: number;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  amount: number;

  @Column({ type: 'date' })
  dueDate: Date;

  @Column({ type: 'varchar', length: 20, default: 'UNPAID' })
  status: PaymentStatus;

  @Column({ type: 'timestamp', nullable: true })
  paidAt: Date | null;

  @ManyToOne(() => InstallmentPlan, (plan) => plan.payments, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'planId' })
  plan: InstallmentPlan;
}
