import { Test, TestingModule } from '@nestjs/testing';
import { INestMicroservice } from '@nestjs/common';
import { ClientsModule, Transport, ClientProxy } from '@nestjs/microservices';
import { of, lastValueFrom } from 'rxjs';
import { TaxiController } from './taxi.controller';
import { TaxiService } from './taxi.service';
import { Ride } from './entities/ride.entity';
import { RideStatus } from './enums/ride-status.enum';
import { getRepositoryToken } from '@nestjs/typeorm';
import { TypeOrmModule } from '@nestjs/typeorm';

/**
 * Unit test verifying that TaxiController correctly routes
 * TCP message patterns to TaxiService methods and returns their results.
 *
 * Repository + ClientProxy are mocked — no real DB or network.
 */
describe('TaxiController (TCP message patterns)', () => {
  let app: INestMicroservice;
  let client: ClientProxy;
  let taxiService: jest.Mocked<TaxiService>;

  const mockRide: Partial<Ride> = {
    id: 'ride-uuid-1',
    riderId: 1,
    status: RideStatus.REQUESTED,
  };

  beforeAll(async () => {
    taxiService = {
      createRide: jest.fn().mockResolvedValue({ ride: mockRide, payment: null, fareDetails: {} }),
      completeRide: jest.fn().mockResolvedValue({ ...mockRide, status: RideStatus.COMPLETED }),
      getRide: jest.fn().mockResolvedValue(mockRide),
      getUserRides: jest.fn().mockResolvedValue([mockRide]),
      updateRide: jest.fn().mockResolvedValue(mockRide),
      cancelRide: jest.fn().mockResolvedValue({ ...mockRide, status: RideStatus.CANCELLED }),
    } as unknown as jest.Mocked<TaxiService>;

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ClientsModule.register([{ name: 'TAXI_TEST_CLIENT', transport: Transport.TCP }]),
      ],
      providers: [
        { provide: TaxiService, useValue: taxiService },
        { provide: getRepositoryToken(Ride), useValue: {} },
        { provide: 'CORE_SERVICE', useValue: { send: jest.fn() } },
        { provide: 'PAYMENT_SERVICE', useValue: { send: jest.fn() } },
      ],
      controllers: [TaxiController],
    }).compile();

    app = moduleFixture.createNestMicroservice({ transport: Transport.TCP });
    await app.listen();

    client = app.get('TAXI_TEST_CLIENT');
    await app.connectTransportListener(client as any);
  });

  afterAll(async () => {
    await app.close();
  });

  it('handles ride_create pattern', async () => {
    const dto = {
      riderId: 1,
      pickupLocation: { lat: 35.7, lng: 51.4, address: 'A' },
      dropoffLocation: { lat: 35.8, lng: 51.5, address: 'B' },
      distanceInKm: 10,
      durationInSeconds: 600,
    };

    const result = await lastValueFrom(client.send('ride_create', dto));

    expect(taxiService.createRide).toHaveBeenCalledWith(dto);
    expect(result.ride.id).toBe('ride-uuid-1');
  });

  it('handles ride_complete pattern', async () => {
    const result = await lastValueFrom(
      client.send('ride_complete', { rideId: 'ride-uuid-1' }),
    );

    expect(taxiService.completeRide).toHaveBeenCalledWith('ride-uuid-1');
    expect(result.status).toBe(RideStatus.COMPLETED);
  });

  it('handles ride_get_by_id pattern', async () => {
    const result = await lastValueFrom(
      client.send('ride_get_by_id', { rideId: 'ride-uuid-1' }),
    );

    expect(taxiService.getRide).toHaveBeenCalledWith('ride-uuid-1');
    expect(result.id).toBe('ride-uuid-1');
  });

  it('handles ride_get_user_rides pattern', async () => {
    const result = await lastValueFrom(
      client.send('ride_get_user_rides', { userId: 1 }),
    );

    expect(taxiService.getUserRides).toHaveBeenCalledWith(1);
    expect(result).toHaveLength(1);
  });

  it('handles ride_update pattern', async () => {
    const dto = { status: RideStatus.ACCEPTED };
    const result = await lastValueFrom(
      client.send('ride_update', { rideId: 'ride-uuid-1', dto }),
    );

    expect(taxiService.updateRide).toHaveBeenCalledWith('ride-uuid-1', dto);
    expect(result.id).toBe('ride-uuid-1');
  });

  it('handles ride_cancel pattern', async () => {
    const result = await lastValueFrom(
      client.send('ride_cancel', { rideId: 'ride-uuid-1', reason: 'changed mind' }),
    );

    expect(taxiService.cancelRide).toHaveBeenCalledWith('ride-uuid-1', 'changed mind');
    expect(result.status).toBe(RideStatus.CANCELLED);
  });
});
