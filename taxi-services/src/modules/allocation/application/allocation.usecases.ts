import { Injectable, Inject, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Ride } from '../../taxi/entities/ride.entity';
import { RideStatus } from '../../taxi/enums/ride-status.enum';
import { DRIVER_LOCATION_PORT, DriverLocationPort} from '../../driver/domain/ports/driver-location.port';
import {
  DRIVER_NOTIFICATION_PORT,
  DriverNotificationPort,
  RideOffer,
} from '../../driver/domain/ports/driver-notification.port';
import { ALLOCATION_PORT, AllocationPort } from '../domain/ports/allocation.port';

export interface BroadcastRideInput {
  rideId: string;
  riderId: number;
  pickup: { lat: number; lng: number; address: string };
  dropoff: { lat: number; lng: number; address: string };
  estimatedFare: number;
  estimatedDistanceKm: number;
  estimatedDurationSeconds: number;
  vehicleType?: string;
  searchRadiusKm?: number;
  maxDrivers?: number;
}

export interface BroadcastRideOutput {
  rideId: string;
  offeredDriverCount: number;
  offeredDriverIds: string[];
  offerExpiresAt: number;
}

export interface AcceptRideOutput {
  rideId: string;
  status: 'WINNER' | 'ALREADY_ALLOCATED';
  winningDriverId: string | null;
  ride: Ride;
}


@Injectable()
export class BroadcastRideOfferUseCase {
  private readonly OFFER_TTL_SECONDS = 30;

  constructor(
    @Inject(DRIVER_LOCATION_PORT) private readonly locationPort: DriverLocationPort,
    @Inject(DRIVER_NOTIFICATION_PORT) private readonly notificationPort: DriverNotificationPort,
    @Inject(ALLOCATION_PORT) private readonly allocationPort: AllocationPort,
  ) {}

  async execute(input: BroadcastRideInput): Promise<BroadcastRideOutput> {
    const radius = input.searchRadiusKm ?? 3;
    const maxDrivers = input.maxDrivers ?? 10;

    const nearbyDrivers = await this.locationPort.findNearby(
      input.pickup.lat,
      input.pickup.lng,
      radius,
      maxDrivers,
    );

    if (nearbyDrivers.length === 0) {
      return {
        rideId: input.rideId,
        offeredDriverCount: 0,
        offeredDriverIds: [],
        offerExpiresAt: 0,
      };
    }

    const driverIds = nearbyDrivers.map((d) => d.driverId);
    await this.allocationPort.recordOfferedDrivers(input.rideId, driverIds, this.OFFER_TTL_SECONDS);

    const offerExpiresAt = Date.now() + this.OFFER_TTL_SECONDS * 1000;

    const offer: RideOffer = {
      rideId: input.rideId,
      riderId: input.riderId,
      pickup: input.pickup,
      dropoff: input.dropoff,
      estimatedFare: input.estimatedFare,
      estimatedDistanceKm: input.estimatedDistanceKm,
      estimatedDurationSeconds: input.estimatedDurationSeconds,
      vehicleType: input.vehicleType,
      expiresAt: offerExpiresAt,
    };

    await this.notificationPort.broadcastRideOffer(driverIds, offer);

    return {
      rideId: input.rideId,
      offeredDriverCount: driverIds.length,
      offeredDriverIds: driverIds,
      offerExpiresAt,
    };
  }
}

@Injectable()
export class AcceptRideUseCase {
  constructor(
    @Inject(ALLOCATION_PORT) private readonly allocationPort: AllocationPort,
    @Inject(DRIVER_NOTIFICATION_PORT) private readonly notificationPort: DriverNotificationPort,
    @InjectRepository(Ride)
    private readonly rideRepo: Repository<Ride>,
  ) {}

  async execute(driverId: string, userId: number, rideId: string): Promise<AcceptRideOutput> {
    const result = await this.allocationPort.tryAcquireRide(rideId, driverId, Date.now() + 30_000);

    if (result === 'ALREADY_ALLOCATED') {
      const winner = await this.allocationPort.getWinnerDriverId(rideId);
      return {
        rideId,
        status: 'ALREADY_ALLOCATED',
        winningDriverId: winner,
        ride: null as any,
      };
    }

    let ride: Ride | null = null;
    try {
      ride = await this.rideRepo.findOne({ where: { id: rideId } });
    } catch (err: any) {if (err?.driverError?.code === '22P02' || err?.code === '22P02') {
        await this.allocationPort.releaseAllocation(rideId);
        throw new BadRequestException(`شناسه سفر معتبر نیست (must be a valid UUID): ${rideId}`);
      }
      throw err;
    }
    if (!ride) {
      await this.allocationPort.releaseAllocation(rideId);
      throw new NotFoundException(`Ride with id ${rideId} not found!`);
    }

    if (ride.status !== RideStatus.REQUESTED) {
      await this.allocationPort.releaseAllocation(rideId);
      throw new BadRequestException(`Ride ${rideId} is not in REQUESTED state (current: ${ride.status})`);
    }

    ride.status = RideStatus.ACCEPTED;
    ride.acceptedAt = new Date();(ride as any).acceptedByDriverId = parseInt(driverId, 10);
    await this.rideRepo.save(ride);

    const offeredDrivers = await this.allocationPort.getOfferedDrivers(rideId);
    const losers = offeredDrivers.filter((id) => id !== driverId);
    if (losers.length > 0) {
      await this.notificationPort.notifyOfferClosed(losers, rideId, driverId);
    }
    return {
      rideId,
      status: 'WINNER',
      winningDriverId: driverId,
      ride,
    };
  }
}
