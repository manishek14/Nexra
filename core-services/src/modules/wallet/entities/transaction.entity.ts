// src/modules/wallet/entities/transaction.entity.ts
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { Wallet } from './wallet.entity';
import { TransactionType } from '../enums/transaction-type.enum';
import { BigIntToNumberTransformer } from './bigint-transformer';

@Entity('transactions')
export class Transaction {
  @PrimaryGeneratedColumn()
  id!: number;

  @ManyToOne(() => Wallet, { eager: true })
  @JoinColumn()
  wallet!: Wallet;

  @Column({ type: 'enum', enum: TransactionType })
  type!: TransactionType; 

  @Column({ type: 'bigint', transformer: BigIntToNumberTransformer })
  amount!: number;

  @Column({ type: 'bigint', transformer: BigIntToNumberTransformer })
  balanceAfter!: number;

  @Column({ nullable: true })
  description?: string;

  @Column({ nullable: true })
  referenceId?: string; 

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;
}