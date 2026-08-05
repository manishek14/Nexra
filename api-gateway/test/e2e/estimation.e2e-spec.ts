import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ClientsModule, Transport, ClientProxy } from '@nestjs/microservices';
import { ConfigModule } from '@nestjs/config';
import * as request from 'supertest';
import { of } from 'rxjs';
import { EstimationGatewayService } from '../../src/estimation/estimation.service';
import { EstimationController } from '../../src/estimation/estimation.controller';

describe('Estimation endpoints (e2e, with mocked TAXI_SERVICE)', () => {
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
      providers: [EstimationGatewayService],
      controllers: [EstimationController],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();

    taxiClient = moduleFixture.get('TAXI_SERVICE');
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /estimation/fare', () => {
    const mockResponse = {
      route: { distanceInKm: 12.5, durationInSeconds: 1500, overviewPolyline: 'abc' },
      fare: {
        baseFare: 10000,
        distanceFee: 250000,
        timeFee: 375000,
        serviceFee: 25000,
        surgeMultiplier: 1.0,
        subtotal: 635000,
        discountAmount: 0,
        finalAmount: 635000,
        currency: 'IRR',
      },
      demand: { activeRequests: 5, onlineDrivers: 10 },
    };

    it('returns fare estimation for valid Tehran coordinates', async () => {
      jest.spyOn(taxiClient, 'send').mockReturnValue(of(mockResponse) as any);

      const response = await request(app.getHttpServer())
        .post('/estimation/fare')
        .send({
          pickup: { lat: 35.7, lng: 51.4 },
          dropoff: { lat: 35.8, lng: 51.5 },
          vehicleType: 'ECONOMY',
        })
        .expect(201);

      expect(response.body.fare.finalAmount).toBeGreaterThan(0);
      expect(response.body.fare.currency).toBe('IRR');
      expect(response.body.route.distanceInKm).toBeGreaterThan(0);
    });

    it('rejects missing pickup', async () => {
      await request(app.getHttpServer())
        .post('/estimation/fare')
        .send({
          dropoff: { lat: 35.8, lng: 51.5 },
        })
        .expect(400);
    });

    it('rejects missing dropoff', async () => {
      await request(app.getHttpServer())
        .post('/estimation/fare')
        .send({
          pickup: { lat: 35.7, lng: 51.4 },
        })
        .expect(400);
    });

    it('rejects out-of-range latitude', async () => {
      await request(app.getHttpServer())
        .post('/estimation/fare')
        .send({
          pickup: { lat: 95, lng: 51.4 }, // lat > 90
          dropoff: { lat: 35.8, lng: 51.5 },
        })
        .expect(400);
    });

    it('rejects out-of-range longitude', async () => {
      await request(app.getHttpServer())
        .post('/estimation/fare')
        .send({
          pickup: { lat: 35.7, lng: 51.4 },
          dropoff: { lat: 35.8, lng: 200 }, // lng > 180
        })
        .expect(400);
    });

    it('accepts optional discountAmount', async () => {
      jest.spyOn(taxiClient, 'send').mockReturnValue(of(mockResponse) as any);

      await request(app.getHttpServer())
        .post('/estimation/fare')
        .send({
          pickup: { lat: 35.7, lng: 51.4 },
          dropoff: { lat: 35.8, lng: 51.5 },
          discountAmount: 50000,
        })
        .expect(201);
    });

    it('accepts optional waypoints', async () => {
      jest.spyOn(taxiClient, 'send').mockReturnValue(of(mockResponse) as any);

      await request(app.getHttpServer())
        .post('/estimation/fare')
        .send({
          pickup: { lat: 35.7, lng: 51.4 },
          dropoff: { lat: 35.8, lng: 51.5 },
          waypoints: [{ lat: 35.75, lng: 51.45 }],
        })
        .expect(201);
    });

    it('rejects negative discountAmount', async () => {
      await request(app.getHttpServer())
        .post('/estimation/fare')
        .send({
          pickup: { lat: 35.7, lng: 51.4 },
          dropoff: { lat: 35.8, lng: 51.5 },
          discountAmount: -1000,
        })
        .expect(400);
    });
  });
});
