import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';
import { DriverStatus } from '../domain/driver-status.enum';


@Entity('drivers')
export class Driver {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  @Index()
  userId: number;

  @Column({ nullable: true })
  nationalId?: string;

  @Column({ type: 'jsonb', nullable: true })
  vehicleInfo?: {
    plate: string;
    model: string;
    color: string;
    year?: number;
  };

  @Column({ type: 'simple-array', nullable: true })
  supportedVehicleTypes?: string[];

  @Column({ type: 'enum', enum: DriverStatus, default: DriverStatus.PENDING })
  status: DriverStatus;

  @Column({ default: false })
  isOnline: boolean;

  @Column({ type: 'float', default: 5.0 })
  rating: number;

  @Column({ type: 'int', default: 0 })
  totalRides: number;

  @Column({ nullable: true })
  licenseNumber?: string;

  @Column({ nullable: true })
  licenseImageUrl?: string;

  @Column({ nullable: true })
  licenseBackImageUrl?: string;

  @Column({ nullable: true })
  faceImageUrl?: string;

  @Column({ nullable: true })
  vehicleImageUrl?: string;

  @Column({ nullable: true })
  plateImageUrl?: string;

  @Column({ nullable: true })
  referralCode?: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
