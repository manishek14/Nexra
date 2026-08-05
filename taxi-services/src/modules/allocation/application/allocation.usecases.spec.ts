import {
  BroadcastRideOfferUseCase,
  AcceptRideUseCase,
  BroadcastRideInput,
} from './allocation.usecases';
import {
  DriverLocationPort,
  DRIVER_LOCATION_PORT,
  NearbyDriver,
} from '../../driver/domain/ports/driver-location.port';
import {
  DriverNotificationPort,
  DRIVER_NOTIFICATION_PORT,
  RideOffer,
} from '../../driver/domain/ports/driver-notification.port';
import {
  AllocationPort,
  ALLOCATION_PORT,
} from '../domain/ports/allocation.port';
import { Ride } from '../../taxi/entities/ride.entity';
import { RideStatus } from '../../taxi/enums/ride-status.enum';
import { Repository } from 'typeorm';
import { BadRequestException, NotFoundException } from '@nestjs/common';

describe('BroadcastRideOfferUseCase', () => {
  let useCase: BroadcastRideOfferUseCase;
  let locationMock: jest.Mocked<DriverLocationPort>;
  let notificationMock: jest.Mocked<DriverNotificationPort>;
  let allocationMock: jest.Mocked<AllocationPort>;

  const baseInput: BroadcastRideInput = {
    rideId: 'ride-uuid-1',
    riderId: 1,
    pickup: { lat: 35.7, lng: 51.4, address: 'Azadi' },
    dropoff: { lat: 35.8, lng: 51.5, address: 'Tajrish' },
    estimatedFare: 100000,
    estimatedDistanceKm: 12.5,
    estimatedDurationSeconds: 1500,
    vehicleType: 'ECONOMY',
  };

  beforeEach(() => {
    locationMock = {
      updateLocation: jest.fn(),
      removeDriver: jest.fn(),
      findNearby: jest.fn(),
      getLocation: jest.fn(),
    };
    notificationMock = {
      sendRideOffer: jest.fn(),
      broadcastRideOffer: jest.fn(),
      notifyOfferClosed: jest.fn(),
    };
    allocationMock = {
      tryAcquireRide: jest.fn(),
      getWinnerDriverId: jest.fn(),
      releaseAllocation: jest.fn(),
      recordOfferedDrivers: jest.fn(),
      getOfferedDrivers: jest.fn(),
    };
    useCase = new BroadcastRideOfferUseCase(locationMock, notificationMock, allocationMock);
  });

  describe('happy path with nearby drivers', () => {
    const nearbyDrivers: NearbyDriver[] = [
      { driverId: 'driver-1', userId: 11, distanceKm: 1.2, lat: 35.71, lng: 51.41 },
      { driverId: 'driver-2', userId: 12, distanceKm: 2.1, lat: 35.69, lng: 51.42 },
      { driverId: 'driver-3', userId: 13, distanceKm: 2.8, lat: 35.68, lng: 51.40 },
    ];

    it('finds nearby drivers, records them, and broadcasts offer', async () => {
      locationMock.findNearby.mockResolvedValue(nearbyDrivers);

      const result = await useCase.execute(baseInput);

      expect(locationMock.findNearby).toHaveBeenCalledWith(35.7, 51.4, 3, 10);
      expect(allocationMock.recordOfferedDrivers).toHaveBeenCalledWith(
        'ride-uuid-1',
        ['driver-1', 'driver-2', 'driver-3'],
        30,
      );
      expect(notificationMock.broadcastRideOffer).toHaveBeenCalledTimes(1);
      const [driverIds, offer] = notificationMock.broadcastRideOffer.mock.calls[0];
      expect(driverIds).toEqual(['driver-1', 'driver-2', 'driver-3']);
      expect(offer.rideId).toBe('ride-uuid-1');
      expect(offer.estimatedFare).toBe(100000);
      expect(offer.expiresAt).toBeGreaterThan(Date.now());

      expect(result.rideId).toBe('ride-uuid-1');
      expect(result.offeredDriverCount).toBe(3);
      expect(result.offeredDriverIds).toEqual(['driver-1', 'driver-2', 'driver-3']);
      expect(result.offerExpiresAt).toBeGreaterThan(Date.now());
    });

    it('uses custom searchRadiusKm and maxDrivers when provided', async () => {
      locationMock.findNearby.mockResolvedValue([]);

      await useCase.execute({ ...baseInput, searchRadiusKm: 5, maxDrivers: 20 });

      expect(locationMock.findNearby).toHaveBeenCalledWith(35.7, 51.4, 5, 20);
    });

    it('forwards vehicleType in the offer when provided', async () => {
      locationMock.findNearby.mockResolvedValue(nearbyDrivers);

      await useCase.execute({ ...baseInput, vehicleType: 'PREMIUM' });

      const offer = notificationMock.broadcastRideOffer.mock.calls[0][1] as RideOffer;
      expect(offer.vehicleType).toBe('PREMIUM');
    });
  });

  describe('no nearby drivers', () => {
    it('returns zero offered drivers without broadcasting', async () => {
      locationMock.findNearby.mockResolvedValue([]);

      const result = await useCase.execute(baseInput);

      expect(result.offeredDriverCount).toBe(0);
      expect(result.offeredDriverIds).toEqual([]);
      expect(result.offerExpiresAt).toBe(0);
      expect(notificationMock.broadcastRideOffer).not.toHaveBeenCalled();
      expect(allocationMock.recordOfferedDrivers).not.toHaveBeenCalled();
    });
  });
});

describe('AcceptRideUseCase', () => {
  let useCase: AcceptRideUseCase;
  let allocationMock: jest.Mocked<AllocationPort>;
  let notificationMock: jest.Mocked<DriverNotificationPort>;
  let rideRepoMock: jest.Mocked<Repository<Ride>>;

  const rideId = 'ride-uuid-1';
  const driverId = 'driver-5';
  const userId = 15;

  const mockRide = {
    id: rideId,
    riderId: 1,
    status: RideStatus.REQUESTED,
    acceptedAt: null,
    acceptedByDriverId: null,
  } as unknown as Ride;

  beforeEach(() => {
    allocationMock = {
      tryAcquireRide: jest.fn(),
      getWinnerDriverId: jest.fn(),
      releaseAllocation: jest.fn(),
      recordOfferedDrivers: jest.fn(),
      getOfferedDrivers: jest.fn(),
    };
    notificationMock = {
      sendRideOffer: jest.fn(),
      broadcastRideOffer: jest.fn(),
      notifyOfferClosed: jest.fn(),
    };
    rideRepoMock = {
      findOne: jest.fn(),
      save: jest.fn(),
    } as unknown as jest.Mocked<Repository<Ride>>;

    useCase = new AcceptRideUseCase(allocationMock, notificationMock, rideRepoMock);
  });

  describe('winner scenario', () => {
    it('acquires the ride, marks as ACCEPTED, and notifies losers', async () => {
      allocationMock.tryAcquireRide.mockResolvedValue('WINNER');
      rideRepoMock.findOne.mockResolvedValue(mockRide as any);
      allocationMock.getOfferedDrivers.mockResolvedValue(['driver-1', 'driver-2', driverId]);

      const result = await useCase.execute(driverId, userId, rideId);

      expect(allocationMock.tryAcquireRide).toHaveBeenCalledWith(rideId, driverId, expect.any(Number));
      expect(rideRepoMock.findOne).toHaveBeenCalledWith({ where: { id: rideId } });
      expect(rideRepoMock.save).toHaveBeenCalled();
      // ride should be marked as ACCEPTED with acceptedByDriverId
      const savedRide = rideRepoMock.save.mock.calls[0][0] as Ride;
      expect(savedRide.status).toBe(RideStatus.ACCEPTED);
      expect(savedRide.acceptedAt).toBeInstanceOf(Date);
      expect((savedRide as any).acceptedByDriverId).toBe(parseInt(driverId, 10));
      // notify losers (everyone except winner)
      expect(notificationMock.notifyOfferClosed).toHaveBeenCalledWith(
        ['driver-1', 'driver-2'],
        rideId,
        driverId,
      );

      expect(result.status).toBe('WINNER');
      expect(result.winningDriverId).toBe(driverId);
      expect(result.ride).toBe(savedRide);
    });

    it('does not notify losers when there are no other offered drivers', async () => {
      allocationMock.tryAcquireRide.mockResolvedValue('WINNER');
      rideRepoMock.findOne.mockResolvedValue(mockRide as any);
      allocationMock.getOfferedDrivers.mockResolvedValue([driverId]);

      await useCase.execute(driverId, userId, rideId);

      expect(notificationMock.notifyOfferClosed).not.toHaveBeenCalled();
    });
  });

  describe('already allocated scenario', () => {
    it('returns ALREADY_ALLOCATED status without modifying ride', async () => {
      allocationMock.tryAcquireRide.mockResolvedValue('ALREADY_ALLOCATED');
      allocationMock.getWinnerDriverId.mockResolvedValue('driver-other');

      const result = await useCase.execute(driverId, userId, rideId);

      expect(rideRepoMock.findOne).not.toHaveBeenCalled();
      expect(rideRepoMock.save).not.toHaveBeenCalled();
      expect(notificationMock.notifyOfferClosed).not.toHaveBeenCalled();
      expect(result.status).toBe('ALREADY_ALLOCATED');
      expect(result.winningDriverId).toBe('driver-other');
      expect(result.ride).toBeNull();
    });
  });

  describe('failure scenarios', () => {
    it('releases allocation and throws NotFound when ride does not exist', async () => {
      allocationMock.tryAcquireRide.mockResolvedValue('WINNER');
      rideRepoMock.findOne.mockResolvedValue(null);

      await expect(useCase.execute(driverId, userId, rideId)).rejects.toThrow(NotFoundException);

      expect(allocationMock.releaseAllocation).toHaveBeenCalledWith(rideId);
    });

    it('releases allocation and throws BadRequest when ride is not REQUESTED', async () => {
      allocationMock.tryAcquireRide.mockResolvedValue('WINNER');
      const alreadyAccepted = { ...mockRide, status: RideStatus.ACCEPTED } as any;
      rideRepoMock.findOne.mockResolvedValue(alreadyAccepted);

      await expect(useCase.execute(driverId, userId, rideId)).rejects.toThrow(BadRequestException);

      expect(allocationMock.releaseAllocation).toHaveBeenCalledWith(rideId);
      expect(rideRepoMock.save).not.toHaveBeenCalled();
    });

    it('releases allocation and throws BadRequest when rideId is not a valid UUID', async () => {
      allocationMock.tryAcquireRide.mockResolvedValue('WINNER');
      const pgError: any = new Error('invalid input syntax for type uuid');
      pgError.code = '22P02';
      pgError.driverError = { code: '22P02' };
      rideRepoMock.findOne.mockRejectedValue(pgError);

      await expect(useCase.execute(driverId, userId, 'not-a-uuid')).rejects.toThrow(BadRequestException);

      expect(allocationMock.releaseAllocation).toHaveBeenCalledWith('not-a-uuid');
    });
  });
});
