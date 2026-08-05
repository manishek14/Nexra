import { EstimateFareUseCase } from './estimate-fare.usecase';
import { RoutingPort, RouteInfo, ROUTING_PORT, Point } from '../domain/ports/routing.port';
import { DemandPort, DEMAND_PORT, DemandSnapshot } from '../domain/ports/demand.port';
import { BadRequestException } from '@nestjs/common';

describe('EstimateFareUseCase', () => {
  let useCase: EstimateFareUseCase;
  let routingMock: jest.Mocked<RoutingPort>;
  let demandMock: jest.Mocked<DemandPort>;

  const TehranAzadi: Point = { lat: 35.7006, lng: 51.3499 };
  const TehranTajrish: Point = { lat: 35.7566, lng: 51.4133 };

  beforeEach(() => {
    routingMock = {
      getRoute: jest.fn(),
    };
    demandMock = {
      getDemand: jest.fn(),
    };
    useCase = new EstimateFareUseCase(routingMock, demandMock);
  });

  const validRoute: RouteInfo = {
    distanceInKm: 12.5,
    durationInSeconds: 1500,
    overviewPolyline: 'abc123',
  };

  const normalDemand: DemandSnapshot = {
    activeRequests: 5,
    onlineDrivers: 10, // ratio = 0.5 → surge = 1.0
  };

  describe('happy path', () => {
    it('returns fare estimation with route, demand, and fare breakdown', async () => {
      routingMock.getRoute.mockResolvedValue(validRoute);
      demandMock.getDemand.mockResolvedValue(normalDemand);

      const result = await useCase.execute({
        pickup: TehranAzadi,
        dropoff: TehranTajrish,
        vehicleType: 'ECONOMY',
      });

      expect(result.route.distanceInKm).toBe(12.5);
      expect(result.route.durationInSeconds).toBe(1500);
      expect(result.route.overviewPolyline).toBe('abc123');
      expect(result.fare).toBeDefined();
      expect(result.fare.currency).toBe('IRR');
      expect(result.fare.distanceFee).toBeGreaterThan(0);
      expect(result.demand.activeRequests).toBe(5);
      expect(result.demand.onlineDrivers).toBe(10);
    });

    it('defaults vehicleType to ECONOMY when not provided', async () => {
      routingMock.getRoute.mockResolvedValue(validRoute);
      demandMock.getDemand.mockResolvedValue(normalDemand);

      const result = await useCase.execute({
        pickup: TehranAzadi,
        dropoff: TehranTajrish,
      });

      // ECONOMY baseFare is 10000
      expect(result.fare.baseFare).toBe(10000);
    });

    it('passes waypoints to routing port', async () => {
      routingMock.getRoute.mockResolvedValue(validRoute);
      demandMock.getDemand.mockResolvedValue(normalDemand);
      const waypoints: Point[] = [{ lat: 35.72, lng: 51.38 }];

      await useCase.execute({
        pickup: TehranAzadi,
        dropoff: TehranTajrish,
        waypoints,
      });

      expect(routingMock.getRoute).toHaveBeenCalledWith(
        TehranAzadi,
        TehranTajrish,
        waypoints,
      );
    });
  });

  describe('input validation', () => {
    it('throws BadRequestException when pickup is missing', async () => {
      await expect(
        useCase.execute({
          pickup: null as any,
          dropoff: TehranTajrish,
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws BadRequestException when dropoff is missing', async () => {
      await expect(
        useCase.execute({
          pickup: TehranAzadi,
          dropoff: null as any,
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws BadRequestException when pickup and dropoff are identical', async () => {
      await expect(
        useCase.execute({
          pickup: TehranAzadi,
          dropoff: TehranAzadi,
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws BadRequestException when pickup coordinates are outside Iran', async () => {
      await expect(
        useCase.execute({
          pickup: { lat: 50.0, lng: 0.0 }, // London
          dropoff: TehranTajrish,
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws BadRequestException when dropoff coordinates are outside Iran', async () => {
      await expect(
        useCase.execute({
          pickup: TehranAzadi,
          dropoff: { lat: 40.0, lng: -74.0 }, // New York
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('accepts coordinates on Iran boundary (lat=25, lng=44)', async () => {
      routingMock.getRoute.mockResolvedValue(validRoute);
      demandMock.getDemand.mockResolvedValue(normalDemand);

      await expect(
        useCase.execute({
          pickup: { lat: 25.0, lng: 44.0 },
          dropoff: { lat: 26.0, lng: 45.0 },
        }),
      ).resolves.toBeDefined();
    });

    it('accepts coordinates on Iran boundary (lat=40, lng=64)', async () => {
      routingMock.getRoute.mockResolvedValue(validRoute);
      demandMock.getDemand.mockResolvedValue(normalDemand);

      await expect(
        useCase.execute({
          pickup: { lat: 40.0, lng: 64.0 },
          dropoff: { lat: 39.0, lng: 63.0 },
        }),
      ).resolves.toBeDefined();
    });
  });

  describe('routing port failures', () => {
    it('throws BadRequestException when routing returns 404 (route not found)', async () => {
      const err: any = new Error('Not Found');
      err.response = { status: 404 };
      routingMock.getRoute.mockRejectedValue(err);

      await expect(
        useCase.execute({
          pickup: TehranAzadi,
          dropoff: TehranTajrish,
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws BadRequestException when routing returns 429 (rate limit)', async () => {
      const err: any = new Error('Too Many Requests');
      err.response = { status: 429 };
      routingMock.getRoute.mockRejectedValue(err);

      await expect(
        useCase.execute({
          pickup: TehranAzadi,
          dropoff: TehranTajrish,
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('rethrows non-404/non-429 errors as-is', async () => {
      const err: any = new Error('Server Error');
      err.response = { status: 500 };
      routingMock.getRoute.mockRejectedValue(err);

      await expect(
        useCase.execute({
          pickup: TehranAzadi,
          dropoff: TehranTajrish,
        }),
      ).rejects.toThrow('Server Error');
    });

    it('throws BadRequestException when route has zero distance', async () => {
      routingMock.getRoute.mockResolvedValue({
        distanceInKm: 0,
        durationInSeconds: 0,
      });

      await expect(
        useCase.execute({
          pickup: TehranAzadi,
          dropoff: TehranTajrish,
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws BadRequestException when route has negative distance', async () => {
      routingMock.getRoute.mockResolvedValue({
        distanceInKm: -5,
        durationInSeconds: 100,
      });

      await expect(
        useCase.execute({
          pickup: TehranAzadi,
          dropoff: TehranTajrish,
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('demand port resilience', () => {
    it('continues with default demand values when demand port fails', async () => {
      routingMock.getRoute.mockResolvedValue(validRoute);
      demandMock.getDemand.mockRejectedValue(new Error('Redis down'));

      const result = await useCase.execute({
        pickup: TehranAzadi,
        dropoff: TehranTajrish,
      });

      // Falls back to {activeRequests: 0, onlineDrivers: 0}
      expect(result.demand.activeRequests).toBe(0);
      expect(result.demand.onlineDrivers).toBe(0);
      // Surge should still be computed (no drivers → max surge)
      expect(result.fare.surgeMultiplier).toBeGreaterThanOrEqual(1.0);
    });
  });

  describe('surge behavior integration', () => {
    it('applies surge multiplier when demand exceeds drivers', async () => {
      routingMock.getRoute.mockResolvedValue(validRoute);
      demandMock.getDemand.mockResolvedValue({
        activeRequests: 20, // ratio = 2 → surge = 1.5
        onlineDrivers: 10,
      });

      const result = await useCase.execute({
        pickup: TehranAzadi,
        dropoff: TehranTajrish,
        vehicleType: 'ECONOMY',
      });

      expect(result.fare.surgeMultiplier).toBe(1.5);
      expect(result.fare.subtotal).toBeGreaterThan(result.fare.baseFare + result.fare.distanceFee + result.fare.timeFee + result.fare.serviceFee);
    });

    it('applies no surge when drivers exceed requests', async () => {
      routingMock.getRoute.mockResolvedValue(validRoute);
      demandMock.getDemand.mockResolvedValue({
        activeRequests: 5,
        onlineDrivers: 20, // ratio = 0.25 → surge = 1.0
      });

      const result = await useCase.execute({
        pickup: TehranAzadi,
        dropoff: TehranTajrish,
      });

      expect(result.fare.surgeMultiplier).toBe(1.0);
    });
  });

  describe('discount handling', () => {
    it('applies discount to final amount', async () => {
      routingMock.getRoute.mockResolvedValue(validRoute);
      demandMock.getDemand.mockResolvedValue(normalDemand);

      const result = await useCase.execute({
        pickup: TehranAzadi,
        dropoff: TehranTajrish,
        discountAmount: 50000,
      });

      expect(result.fare.discountAmount).toBe(50000);
      expect(result.fare.finalAmount).toBe(result.fare.subtotal - 50000);
    });

    it('clamps discount to non-negative finalAmount', async () => {
      routingMock.getRoute.mockResolvedValue(validRoute);
      demandMock.getDemand.mockResolvedValue(normalDemand);

      const result = await useCase.execute({
        pickup: TehranAzadi,
        dropoff: TehranTajrish,
        discountAmount: 10_000_000,
      });

      expect(result.fare.finalAmount).toBe(0);
    });

    it('treats negative discount as zero (defensive)', async () => {
      routingMock.getRoute.mockResolvedValue(validRoute);
      demandMock.getDemand.mockResolvedValue(normalDemand);

      const result = await useCase.execute({
        pickup: TehranAzadi,
        dropoff: TehranTajrish,
        discountAmount: -1000,
      });

      expect(result.fare.discountAmount).toBe(0);
    });
  });
});
