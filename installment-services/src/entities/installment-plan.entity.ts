import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  OneToMany,
} from 'typeorm';
import { PlanStatus } from '../common/installment-status.type';
import { InstallmentPayment } from './installment-payment.entity';

/** طرح خرید قسطی (درخواست اعتباری) */
@Entity('installment_plans')
export class InstallmentPlan {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'int' })
  userId: number;

  @Column({ type: 'varchar', length: 255 })
  productName: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  totalAmount: number;

  @Column({ type: 'int' })
  months: number;

  /** مبلغ پایه هر قسط (قسط آخر ممکن است مابه‌التفاوت رند داشته باشد) */
  @Column({ type: 'decimal', precision: 12, scale: 2 })
  monthlyAmount: number;

  @Column({ type: 'varchar', length: 20, default: 'PENDING' })
  status: PlanStatus;

  /** تاریخ صدور دفترچه قسط */
  @Column({ type: 'timestamp', nullable: true })
  approvedAt: Date | null;

  @OneToMany(() => InstallmentPayment, (payment) => payment.plan)
  payments: InstallmentPayment[];

  @CreateDateColumn()
  createdAt: Date;
}
