import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToOne,
  JoinColumn,
  UpdateDateColumn,
  CreateDateColumn,
  VersionColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { BigIntToNumberTransformer } from './bigint-transformer';

@Entity('wallets')
export class Wallet {
  @PrimaryGeneratedColumn()
  id!: number;

  @OneToOne(() => User, (user) => user.wallet, { nullable: true })
  @JoinColumn()
  user?: User;

  @Column({ type: 'bigint', default: 0, transformer: BigIntToNumberTransformer })
  balance!: number;

  @Column({ default: true })
  isActive!: boolean;

  @VersionColumn({ default: 1 })
  version!: number; 

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt!: Date;
}