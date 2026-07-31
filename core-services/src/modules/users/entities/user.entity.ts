import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  OneToMany,
} from 'typeorm';
import { Wallet } from '../../wallet/entities/wallet.entity';
import { Roles } from '../../auth/enums/user.role.enum';
import { RefreshToken } from '../../auth/entities/refreshToken.entity';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  phone: string;

  @Column({ unique: true, nullable : true })
  email: string;

  @Column({ nullable: true })
  password: string;

  @Column({ default: false })
  isPhoneVerified: boolean;

  @Column({ nullable: true })
  fullName: string;

  @Column({ nullable: true })
  avatar: string;

  @Column({ default: false })
  isBanned: boolean;

  @OneToOne(() => Wallet, (wallet) => wallet.user, {
    cascade: true,
    eager: true,
    nullable: true,
  })
  wallet?: Wallet;

  @Column({ type : "enum", enum : Roles, default : Roles.USER})
  role: Roles;
  
  @OneToMany(() => RefreshToken, rt => rt.user)
  refreshToken : RefreshToken[]

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
