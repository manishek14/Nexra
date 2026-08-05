import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ClientsModule, Transport, ClientProxy } from '@nestjs/microservices';
import { ConfigModule } from '@nestjs/config';
import * as request from 'supertest';
import { of } from 'rxjs';
import { DriverGatewayService } from '../../src/driver/driver.service';
import { DriverController } from '../../src/driver/driver.controller';

describe('Driver endpoints (e2e, with mocked TAXI_SERVICE)', () => {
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
        DriverGatewayService,
        {
          provide: 'APP_GUARD',
          useValue: { canActivate: () => true }, // bypass JWT
        },
      ],
      controllers: [DriverController],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();

    taxiClient = moduleFixture.get('TAXI_SERVICE');
  });

  afterAll(async () => {
    await app.close();
  });

  describe('PATCH /drivers/:driverId/location', () => {
    it('updates driver location', async () => {
      jest.spyOn(taxiClient, 'send').mockReturnValue(of({ success: true }) as any);

      const response = await request(app.getHttpServer())
        .patch('/drivers/1/location')
        .send({ lat: 35.7, lng: 51.4 })
        .expect(200);

      expect(response.body.success).toBe(true);
    });

    it('rejects missing lat', async () => {
      await request(app.getHttpServer())
        .patch('/drivers/1/location')
        .send({ lng: 51.4 })
        .expect(400);
    });

    it('rejects out-of-range latitude', async () => {
      await request(app.getHttpServer())
        .patch('/drivers/1/location')
        .send({ lat: 200, lng: 51.4 })
        .expect(400);
    });

    it('rejects non-numeric driverId', async () => {
      await request(app.getHttpServer())
        .patch('/drivers/abc/location')
        .send({ lat: 35.7, lng: 51.4 })
        .expect(400);
    });
  });

  describe('PATCH /drivers/:driverId/offline', () => {
    it('marks driver as offline', async () => {
      jest.spyOn(taxiClient, 'send').mockReturnValue(of({ success: true }) as any);

      const response = await request(app.getHttpServer())
        .patch('/drivers/1/offline')
        .expect(200);

      expect(response.body.success).toBe(true);
    });
  });

  describe('GET /drivers/nearby', () => {
    it('returns nearby drivers list', async () => {
      const mockDrivers = [
        { driverId: '1', userId: 11, distanceKm: 1.2, lat: 35.71, lng: 51.41 },
        { driverId: '5', userId: 15, distanceKm: 2.1, lat: 35.69, lng: 51.42 },
      ];
      jest.spyOn(taxiClient, 'send').mockReturnValue(of(mockDrivers) as any);

      const response = await request(app.getHttpServer())
        .get('/drivers/nearby')
        .query({ lat: 35.7, lng: 51.4, radiusKm: 3 })
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body).toHaveLength(2);
    });

    it('rejects when radiusKm is missing', async () => {
      await request(app.getHttpServer())
        .get('/drivers/nearby')
        .query({ lat: 35.7, lng: 51.4 })
        .expect(400);
    });

    it('rejects when radiusKm is less than 0.5', async () => {
      await request(app.getHttpServer())
        .get('/drivers/nearby')
        .query({ lat: 35.7, lng: 51.4, radiusKm: 0.1 })
        .expect(400);
    });
  });
});
