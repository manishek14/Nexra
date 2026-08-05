// src/modules/ride/entities/ride.entity.ts
import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { RideStatus } from '../enums/ride-status.enum';
import { RideType } from '../enums/ride-type.enum';
import { BigIntToNumberTransformer } from './bigint-transformer';

@Entity('rides')
export class Ride {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  riderId: number;

  /**
   * شناسه‌ی راننده‌ای که سفر را پذیرفته.
   * فقط بعد از ACCEPT شدن پر می‌شود.
   */
  @Column({ type: 'int', nullable: true })
  acceptedByDriverId?: number;

  @Column({ type: 'enum', enum: RideType, default: RideType.ECONOMY })
  rideType: RideType;

  @Column({ type: 'jsonb' })
  pickupLocation: {
    lat: number;
    lng: number;
    address: string;
  };

  @Column({ type: 'jsonb' })
  dropoffLocation: {
    lat: number;
    lng: number;
    address: string;
  };

  @Column({ type: 'jsonb', nullable: true })
  waypoints?: {
    lat: number;
    lng: number;
    address: string;
  }[];

  // ============ مسافت و زمان ============
  @Column({ type: 'float', default: 0 })
  distanceInKm: number;

  @Column({ type: 'int', default: 0 })
  durationInSeconds: number;

  // ============ قیمت‌گذاری ============
  @Column({ type: 'bigint', default: 0, transformer: BigIntToNumberTransformer })
  baseFare: number;

  @Column({ type: 'bigint', default: 0, transformer: BigIntToNumberTransformer })
  fee: number;

  @Column({ type: 'bigint', default: 0, transformer: BigIntToNumberTransformer })
  discountAmount: number;

  @Column({ type: 'bigint', default: 0, transformer: BigIntToNumberTransformer })
  finalAmount: number;

  // ============ وضعیت سفر ============
  @Column({ type: 'enum', enum: RideStatus, default: RideStatus.REQUESTED })
  status: RideStatus;

  @Column({ type: 'timestamp', nullable: true })
  requestedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  acceptedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  arrivedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  startedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  completedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  cancelledAt?: Date;

  // ============ اطلاعات تکمیلی ============

  @Column({ default: false })
  isCancelledByRider: boolean;

  @Column({ default: false })
  isCancelledByDriver: boolean;

  @Column({ nullable: true })
  cancellationReason?: string;

  @Column({ default: false })
  isRated: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}