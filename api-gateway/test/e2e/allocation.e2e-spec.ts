import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ClientsModule, Transport, ClientProxy } from '@nestjs/microservices';
import { ConfigModule } from '@nestjs/config';
import * as request from 'supertest';
import { of } from 'rxjs';
import { AllocationGatewayService } from '../../src/allocation/allocation.service';
import { AllocationController } from '../../src/allocation/allocation.controller';

describe('Allocation endpoints (e2e, with mocked TAXI_SERVICE)', () => {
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
        AllocationGatewayService,
        {
          provide: 'APP_GUARD',
          useValue: { canActivate: () => true }, // bypass JWT
        },
      ],
      controllers: [AllocationController],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();

    taxiClient = moduleFixture.get('TAXI_SERVICE');
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /allocation/rides/:rideId/broadcast', () => {
    it('broadcasts a ride offer and returns offered driver IDs', async () => {
      const mockBroadcastResponse = {
        rideId: 'ride-uuid-1',
        offeredDriverCount: 3,
        offeredDriverIds: ['1', '5', '8'],
        offerExpiresAt: Date.now() + 30000,
      };
      jest.spyOn(taxiClient, 'send').mockReturnValue(of(mockBroadcastResponse) as any);

      const response = await request(app.getHttpServer())
        .post('/allocation/rides/ride-uuid-1/broadcast')
        .send({ searchRadiusKm: 3, maxDrivers: 10 })
        .expect(201);

      expect(response.body.offeredDriverCount).toBe(3);
      expect(response.body.offeredDriverIds).toHaveLength(3);
      expect(response.body.offerExpiresAt).toBeGreaterThan(Date.now());
    });

    it('forwards custom searchRadiusKm to taxi-service', async () => {
      const mockBroadcastResponse = {
        rideId: 'ride-uuid-1',
        offeredDriverCount: 0,
        offeredDriverIds: [],
        offerExpiresAt: 0,
      };
      const sendSpy = jest.spyOn(taxiClient, 'send').mockReturnValue(of(mockBroadcastResponse) as any);

      await request(app.getHttpServer())
        .post('/allocation/rides/ride-uuid-1/broadcast')
        .send({ searchRadiusKm: 5, maxDrivers: 20 })
        .expect(201);

      const sentData = sendSpy.mock.calls[0][1];
      expect(sentData.searchRadiusKm).toBe(5);
      expect(sentData.maxDrivers).toBe(20);
    });
  });

  describe('PATCH /allocation/rides/:rideId/accept', () => {
    it('accepts a ride as the winner', async () => {
      const mockAcceptResponse = {
        rideId: 'ride-uuid-1',
        status: 'WINNER',
        winningDriverId: '5',
        ride: { id: 'ride-uuid-1', status: 'ACCEPTED', acceptedByDriverId: 5 },
      };
      jest.spyOn(taxiClient, 'send').mockReturnValue(of(mockAcceptResponse) as any);

      const response = await request(app.getHttpServer())
        .patch('/allocation/rides/ride-uuid-1/accept')
        .send({ driverId: 5 })
        .expect(200);

      expect(response.body.status).toBe('WINNER');
      expect(response.body.winningDriverId).toBe('5');
    });

    it('returns ALREADY_ALLOCATED when another driver accepted first', async () => {
      const mockAcceptResponse = {
        rideId: 'ride-uuid-1',
        status: 'ALREADY_ALLOCATED',
        winningDriverId: '8',
        ride: null,
      };
      jest.spyOn(taxiClient, 'send').mockReturnValue(of(mockAcceptResponse) as any);

      const response = await request(app.getHttpServer())
        .patch('/allocation/rides/ride-uuid-1/accept')
        .send({ driverId: 5 })
        .expect(200);

      expect(response.body.status).toBe('ALREADY_ALLOCATED');
      expect(response.body.winningDriverId).toBe('8');
      expect(response.body.ride).toBeNull();
    });

    it('rejects when driverId is missing', async () => {
      await request(app.getHttpServer())
        .patch('/allocation/rides/ride-uuid-1/accept')
        .send({})
        .expect(400);
    });

    it('rejects when driverId is not a positive number', async () => {
      await request(app.getHttpServer())
        .patch('/allocation/rides/ride-uuid-1/accept')
        .send({ driverId: -1 })
        .expect(400);
    });

    it('rejects when driverId is zero', async () => {
      await request(app.getHttpServer())
        .patch('/allocation/rides/ride-uuid-1/accept')
        .send({ driverId: 0 })
        .expect(400);
    });
  });
});
