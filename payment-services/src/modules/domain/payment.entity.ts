// payment-service/src/modules/payment/domain/payment.entity.ts
import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { PaymentStatus } from './payment-status.enum';
import { PaymentProvider } from './payment-provider.enum';

@Entity('payments')
export class Payment {
@PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'bigint', nullable: true })
  orderId: number;

  @Column()
  userId: number;

  @Column({ type: 'bigint' })
  amount: number; // مبلغ به ریال

  @Column({ type: 'enum', enum: PaymentProvider, default: PaymentProvider.ZIBAL })
  provider: PaymentProvider;

  @Column({ type: 'bigint', nullable: true })
  trackId: number; 

  @Column({ type: 'bigint', nullable: true })
  mellatOrderId: number; // orderId یکتای ارسال‌شده به بانک ملت

  @Column({ nullable: true })
  authority: string;

  @Column({ nullable: true })
  refNumber: string; 

  @Column({ nullable: true })
  mobile: string; 

  @Column({ nullable: true })
  description: string;

  @Column({ nullable: true })
  callbackUrl: string; 

  @Column({ type: 'enum', enum: PaymentStatus, default: PaymentStatus.PENDING })
  status: PaymentStatus;

  @Column({ type: 'jsonb', nullable: true })
  providerResponse: any;

  @Column({ type: 'timestamp', nullable: true })
  paidAt: Date;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}