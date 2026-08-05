import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Ride } from './entities/ride.entity';
import { CreateTaxiDto } from './dto/create-taxi.dto';
import { UpdateTaxiDto } from './dto/update-ride.dto';
import { firstValueFrom, timeout, catchError, of } from 'rxjs';
import { RideStatus } from './enums/ride-status.enum';
import { RideType } from './enums/ride-type.enum';

@Injectable()
export class TaxiService {
  private readonly PAYMENT_TIMEOUT_MS = 5000;

  constructor(
    @InjectRepository(Ride)
    private rideRepository: Repository<Ride>,
    @Inject('CORE_SERVICE')
    private coreClient: ClientProxy,
    @Inject('PAYMENT_SERVICE')
    private paymentClient: ClientProxy,
  ) {}

  async createRide(dto: CreateTaxiDto) {
    let user: any;
    try {
      user = await firstValueFrom(
        this.coreClient.send('users_find_by_id', { id: dto.riderId }),
      );
    } catch (err : any) {
      console.error(`core-service call failed: ${err?.message ?? err}`);
      throw new Error('User lookup failed (core-service unavailable)');
    }

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const fareDetails = this.calculateFare(dto);

    const ride = this.rideRepository.create({
      riderId: dto.riderId,
      rideType: dto.rideType || RideType.ECONOMY,
      pickupLocation: dto.pickupLocation,
      dropoffLocation: dto.dropoffLocation,
      waypoints: dto.waypoints,
      baseFare: fareDetails.baseFare,
      fee: fareDetails.fee,
      discountAmount: fareDetails.discountAmount,
      finalAmount: fareDetails.finalAmount,
      distanceInKm: fareDetails.distanceInKm,
      durationInSeconds: fareDetails.durationInSeconds,
      status: RideStatus.REQUESTED,
      requestedAt: new Date(),
      isCancelledByRider: dto.isCancelledByRider || false,
      cancellationReason: dto.cancellationReason,
    });

    await this.rideRepository.save(ride);

    const payment = await this.callPaymentService(
      { cmd: 'payment_create' },
      {
        rideId: ride.id,
        amount: fareDetails.finalAmount,
        userId: dto.riderId,
      },
    );

    return {
      ride,
      payment,
      fareDetails,
    };
  }

  async completeRide(rideId: string) {
    const ride = await this.rideRepository.findOne({ where: { id: rideId } });

    if (!ride) {
      throw new NotFoundException(`Ride with id ${rideId} not found`);
    }

    const paymentResult = await this.callPaymentService(
      { cmd: 'payment_confirm' },
      { rideId },
    );

    if (paymentResult && !paymentResult.success) {
      throw new Error('Payment failed');
    }

    ride.status = RideStatus.COMPLETED;
    ride.completedAt = new Date();
    await this.rideRepository.save(ride);

    return ride;
  }

  async getRide(rideId: string): Promise<Ride> {
    const ride = await this.rideRepository.findOne({ where: { id: rideId } });
    if (!ride) {
      throw new NotFoundException(`Ride with id ${rideId} not found`);
    }
    return ride;
  }

  async getUserRides(userId: number): Promise<Ride[]> {
    console.log(userId);
    
    return this.rideRepository.find({
      where: { riderId: userId },
      order: { createdAt: 'DESC' },
    });
  }

  async updateRide(rideId: string, dto: UpdateTaxiDto): Promise<Ride> {
    const ride = await this.getRide(rideId);

    if (dto.status !== undefined) ride.status = dto.status;
    if (dto.pickupLocation !== undefined) ride.pickupLocation = dto.pickupLocation as any;
    if (dto.dropoffLocation !== undefined) ride.dropoffLocation = dto.dropoffLocation as any;
    if (dto.waypoints !== undefined) ride.waypoints = dto.waypoints as any;
    if (dto.discountAmount !== undefined) ride.discountAmount = dto.discountAmount;
    if (dto.cancellationReason !== undefined) ride.cancellationReason = dto.cancellationReason;
    if (dto.isCancelledByRider !== undefined) ride.isCancelledByRider = dto.isCancelledByRider;
    if (dto.isCancelledByDriver !== undefined) ride.isCancelledByDriver = dto.isCancelledByDriver;

    return this.rideRepository.save(ride);
  }

  async cancelRide(rideId: string, reason: string): Promise<Ride> {
    const ride = await this.getRide(rideId);

    ride.status = RideStatus.CANCELLED;
    ride.cancelledAt = new Date();
    ride.cancellationReason = reason;

    return this.rideRepository.save(ride);
  }

  private async callPaymentService(
    pattern: any,
    data: any,
  ): Promise<any | null> {
    try {
      return await firstValueFrom(
        this.paymentClient.send(pattern, data).pipe(
          timeout(this.PAYMENT_TIMEOUT_MS),
          catchError((err) => {
            console.warn(
              `payment-service unavailable or timed out: ${err?.message ?? err}. Continuing without payment.`,
            );
            return of(null);
          }),
        ),
      );
    } catch (err : any) {
      console.error(
        `payment-service call failed: ${err?.message ?? err}. Continuing without payment.`,
      );
      return null;
    }
  }

  private calculateFare(dto: CreateTaxiDto) {
    const baseFareMap: Record<RideType, number> = {
      [RideType.ECONOMY]: 10000,
      [RideType.PREMIUM]: 25000,
      [RideType.XL]: 35000,
      [RideType.BIKE]: 5000,
      [RideType.PET]: 15000,
      [RideType.LUXURY]: 50000,
    };

    const baseFare = baseFareMap[dto.rideType || RideType.ECONOMY] || 10000;

    const distanceInKm = dto.distanceInKm || 5;
    const durationInSeconds = dto.durationInSeconds || 600;

    const perKmFee = 2000;
    const perMinuteFee = 500;

    const distanceFee = distanceInKm * perKmFee;
    const timeFee = (durationInSeconds / 60) * perMinuteFee;
    const serviceFee = 5000;

    const fee = distanceFee + timeFee + serviceFee;

    const discountAmount = dto.discountAmount || 0;
    const finalAmount = baseFare + fee - discountAmount;

    const safeFinalAmount = Math.max(finalAmount, 0);

    return {
      baseFare,
      fee,
      discountAmount,
      finalAmount: safeFinalAmount,
      distanceInKm,
      durationInSeconds,
    };
  }
}
