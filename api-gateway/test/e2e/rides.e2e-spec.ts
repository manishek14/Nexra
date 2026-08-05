import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ClientsModule, Transport, ClientProxy } from '@nestjs/microservices';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import * as request from 'supertest';
import { of, throwError } from 'rxjs';
import { JwtAuthGuard } from '../../src/core/guards/jwtAuth.guard';
import { Reflector } from '@nestjs/core';
import { TaxiGatewayService } from '../../src/taxi/taxi.service';

// This e2e test verifies the api-gateway's HTTP layer in isolation
// by mocking the underlying TCP microservice calls.

describe('Rides endpoints (e2e, with mocked TAXI_SERVICE)', () => {
  let app: INestApplication;
  let taxiClient: ClientProxy;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true }),
        ClientsModule.registerAsync([
          {
            name: 'TAXI_SERVICE',
            useFactory: () => ({
              transport: Transport.TCP,
              options: { host: '127.0.0.1', port: 14001 },
            }),
          },
        ]),
      ],
      providers: [
        TaxiGatewayService,
        Reflector,
        { provide: APP_GUARD, useValue: { canActivate: () => true } }, // bypass JWT
      ],
      controllers: [require('../../src/taxi/taxi.controller').TaxiController],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();

    taxiClient = moduleFixture.get('TAXI_SERVICE');
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /rides', () => {
    it('creates a ride (Public endpoint, no JWT required)', async () => {
      const mockRideResponse = {
        ride: { id: 'ride-uuid-1', riderId: 1, status: 'REQUESTED' },
        payment: null,
        fareDetails: { baseFare: 10000, finalAmount: 40000 },
      };
      jest.spyOn(taxiClient, 'send').mockReturnValue(of(mockRideResponse) as any);

      const response = await request(app.getHttpServer())
        .post('/rides')
        .send({
          riderId: 1,
          pickupLocation: { lat: 35.7, lng: 51.4, address: 'A' },
          dropoffLocation: { lat: 35.8, lng: 51.5, address: 'B' },
          distanceInKm: 10,
          durationInSeconds: 600,
        })
        .expect(201);

      expect(response.body).toHaveProperty('ride');
      expect(response.body.ride.id).toBe('ride-uuid-1');
    });

    it('rejects invalid payload (missing required fields)', async () => {
      await request(app.getHttpServer())
        .post('/rides')
        .send({
          // missing riderId, pickupLocation, dropoffLocation
        })
        .expect(400);
    });
  });

  describe('GET /rides/:rideId', () => {
    it('forwards to taxi-service with ride_get_by_id pattern', async () => {
      const mockRide = { id: 'ride-uuid-1', status: 'ACCEPTED' };
      const sendSpy = jest.spyOn(taxiClient, 'send').mockReturnValue(of(mockRide) as any);

      const response = await request(app.getHttpServer())
        .get('/rides/ride-uuid-1')
        .expect(200);

      expect(sendSpy).toHaveBeenCalledWith('ride_get_by_id', { rideId: 'ride-uuid-1' });
      expect(response.body.id).toBe('ride-uuid-1');
    });
  });

  describe('GET /rides/user/:userId', () => {
    it('forwards to taxi-service with ride_get_user_rides pattern', async () => {
      const mockRides = [{ id: 'r1' }, { id: 'r2' }];
      const sendSpy = jest.spyOn(taxiClient, 'send').mockReturnValue(of(mockRides) as any);

      const response = await request(app.getHttpServer())
        .get('/rides/user/1')
        .expect(200);

      expect(sendSpy).toHaveBeenCalledWith('ride_get_user_rides', { userId: 1 });
      expect(response.body).toHaveLength(2);
    });
  });

  describe('PATCH /rides/:rideId/complete', () => {
    it('marks a ride as completed', async () => {
      const mockRide = { id: 'ride-uuid-1', status: 'COMPLETED' };
      jest.spyOn(taxiClient, 'send').mockReturnValue(of(mockRide) as any);

      const response = await request(app.getHttpServer())
        .patch('/rides/ride-uuid-1/complete')
        .expect(200);

      expect(response.body.status).toBe('COMPLETED');
    });
  });

  describe('PATCH /rides/:rideId/cancel', () => {
    it('cancels a ride with reason', async () => {
      const mockRide = { id: 'ride-uuid-1', status: 'CANCELLED', cancellationReason: 'changed mind' };
      const sendSpy = jest.spyOn(taxiClient, 'send').mockReturnValue(of(mockRide) as any);

      const response = await request(app.getHttpServer())
        .patch('/rides/ride-uuid-1/cancel')
        .send({ reason: 'changed mind' })
        .expect(200);

      expect(sendSpy).toHaveBeenCalledWith('ride_cancel', {
        rideId: 'ride-uuid-1',
        reason: 'changed mind',
      });
      expect(response.body.status).toBe('CANCELLED');
    });
  });
});
