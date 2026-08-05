import { TaxiService } from './taxi.service';
import { Repository } from 'typeorm';
import { Ride } from './entities/ride.entity';
import { RideStatus } from './enums/ride-status.enum';
import { RideType } from './enums/ride-type.enum';
import { ClientProxy } from '@nestjs/microservices';
import { NotFoundException } from '@nestjs/common';
import { of } from 'rxjs';

describe('TaxiService', () => {
  let service: TaxiService;
  let rideRepo: jest.Mocked<Repository<Ride>>;
  let coreClient: jest.Mocked<ClientProxy>;
  let paymentClient: jest.Mocked<ClientProxy>;

  beforeEach(() => {
    rideRepo = {
      findOne: jest.fn(),
      find: jest.fn(),
      create: jest.fn((entity: any) => entity as Ride),
      save: jest.fn(async (entity: any) => entity as Ride),
    } as unknown as jest.Mocked<Repository<Ride>>;

    coreClient = {
      send: jest.fn(),
    } as unknown as jest.Mocked<ClientProxy>;

    paymentClient = {
      send: jest.fn().mockReturnValue(of({ id: 'pay-1', success: true })),
    } as unknown as jest.Mocked<ClientProxy>;

    service = new TaxiService(rideRepo, coreClient, paymentClient);
  });

  describe('createRide', () => {
    const validDto = {
      riderId: 1,
      pickupLocation: { lat: 35.7, lng: 51.4, address: 'A' },
      dropoffLocation: { lat: 35.8, lng: 51.5, address: 'B' },
      distanceInKm: 10,
      durationInSeconds: 600,
    };

    it('creates ride with REQUESTED status and calculates fare', async () => {
      coreClient.send.mockReturnValue(of({ id: 1, phone: '0912' }) as any);

      const result = await service.createRide(validDto as any);

      expect(coreClient.send).toHaveBeenCalledWith('users_find_by_id', { id: 1 });
      expect(rideRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          riderId: 1,
          status: RideStatus.REQUESTED,
          rideType: RideType.ECONOMY,
        }),
      );
      expect(rideRepo.save).toHaveBeenCalled();
      expect(result.ride).toBeDefined();
      expect(result.fareDetails).toBeDefined();
      expect(result.payment).toBeDefined();
    });

    it('throws when user is not found (core-service returns null)', async () => {
      coreClient.send.mockReturnValue(of(null) as any);

      await expect(service.createRide(validDto as any)).rejects.toThrow(NotFoundException);
    });

    it('throws when core-service call fails', async () => {
      coreClient.send.mockReturnValue({
        pipe: () => ({
          toPromise: () => Promise.reject(new Error('Connection refused')),
        }),
      } as any);

      await expect(service.createRide(validDto as any)).rejects.toThrow('User lookup failed');
    });

    it('continues without payment when payment-service times out', async () => {
      coreClient.send.mockReturnValue(of({ id: 1 }) as any);
      // paymentClient.send returns an observable that errors after timeout
      paymentClient.send.mockReturnValue({
        pipe: jest.fn().mockReturnValue({
          pipe: jest.fn().mockReturnValue(of(null)),
        }),
      } as any);

      // Just verify it doesn't throw — paymentResult will be null
      const result = await service.createRide(validDto as any);
      expect(result.ride).toBeDefined();
    });

    it('defaults distanceInKm to 5 and durationInSeconds to 600 when not provided', async () => {
      coreClient.send.mockReturnValue(of({ id: 1 }) as any);
      const dtoNoDist = { ...validDto, distanceInKm: undefined, durationInSeconds: undefined } as any;

      const result = await service.createRide(dtoNoDist);

      expect(result.fareDetails.distanceInKm).toBe(5);
      expect(result.fareDetails.durationInSeconds).toBe(600);
    });
  });

  describe('getRide', () => {
    it('returns ride when found', async () => {
      const ride = { id: 'ride-1', riderId: 1 } as Ride;
      rideRepo.findOne.mockResolvedValue(ride as any);

      const result = await service.getRide('ride-1');

      expect(result).toBe(ride);
    });

    it('throws NotFoundException when ride does not exist', async () => {
      rideRepo.findOne.mockResolvedValue(null);

      await expect(service.getRide('missing')).rejects.toThrow(NotFoundException);
    });
  });

  describe('getUserRides', () => {
    it('returns all rides for a user ordered by createdAt DESC', async () => {
      const rides = [{ id: 'r1' }, { id: 'r2' }] as Ride[];
      rideRepo.find.mockResolvedValue(rides as any);

      const result = await service.getUserRides(1);

      expect(rideRepo.find).toHaveBeenCalledWith({
        where: { riderId: 1 },
        order: { createdAt: 'DESC' },
      });
      expect(result).toEqual(rides);
    });
  });

  describe('updateRide', () => {
    it('updates only provided fields', async () => {
      const existing = { id: 'r1', status: RideStatus.REQUESTED, discountAmount: 0 } as any;
      rideRepo.findOne.mockResolvedValue(existing);
      rideRepo.save.mockImplementation(async (e) => e);

      const result = await service.updateRide('r1', {
        status: RideStatus.ACCEPTED,
      } as any);

      expect(result.status).toBe(RideStatus.ACCEPTED);
      expect(result.discountAmount).toBe(0); // unchanged
    });
  });

  describe('cancelRide', () => {
    it('sets status to CANCELLED with reason and timestamp', async () => {
      const existing = { id: 'r1', status: RideStatus.REQUESTED } as any;
      rideRepo.findOne.mockResolvedValue(existing);
      rideRepo.save.mockImplementation(async (e) => e);

      const result = await service.cancelRide('r1', 'changed mind');

      expect(result.status).toBe(RideStatus.CANCELLED);
      expect(result.cancellationReason).toBe('changed mind');
      expect(result.cancelledAt).toBeInstanceOf(Date);
    });
  });

  describe('completeRide', () => {
    it('sets status to COMPLETED with timestamp', async () => {
      const existing = { id: 'r1', status: RideStatus.ACCEPTED } as any;
      rideRepo.findOne.mockResolvedValue(existing);
      rideRepo.save.mockImplementation(async (e) => e);

      const result = await service.completeRide('r1');

      expect(result.status).toBe(RideStatus.COMPLETED);
      expect(result.completedAt).toBeInstanceOf(Date);
    });

    it('throws when ride not found', async () => {
      rideRepo.findOne.mockResolvedValue(null);

      await expect(service.completeRide('missing')).rejects.toThrow(NotFoundException);
    });
  });

  describe('calculateFare (private, tested via createRide)', () => {
    it('uses correct base fare for ECONOMY', async () => {
      coreClient.send.mockReturnValue(of({ id: 1 }) as any);

      const result = await service.createRide({
        ...validDto,
        rideType: RideType.ECONOMY,
      } as any);

      // ECONOMY baseFare = 10000, perKm=2000, perMin=500, serviceFee=5000
      // distanceFee = 10 * 2000 = 20000
      // timeFee = (600/60) * 500 = 5000
      // fee = 20000 + 5000 + 5000 = 30000
      // finalAmount = 10000 + 30000 - 0 = 40000
      expect(result.fareDetails.baseFare).toBe(10000);
      expect(result.fareDetails.finalAmount).toBe(40000);
    });

    it('uses higher base fare for LUXURY', async () => {
      coreClient.send.mockReturnValue(of({ id: 1 }) as any);

      const result = await service.createRide({
        ...validDto,
        rideType: RideType.LUXURY,
      } as any);

      expect(result.fareDetails.baseFare).toBe(50000);
    });

    it('clamps finalAmount to zero when discount exceeds total', async () => {
      coreClient.send.mockReturnValue(of({ id: 1 }) as any);

      const result = await service.createRide({
        ...validDto,
        discountAmount: 1_000_000,
      } as any);

      expect(result.fareDetails.finalAmount).toBe(0);
    });
  });
});
