import { Injectable, Inject, BadRequestException } from '@nestjs/common';
import { ROUTING_PORT, RoutingPort, Point } from '../domain/ports/routing.port';
import { DEMAND_PORT, DemandPort } from '../domain/ports/demand.port';
import {
  calculateFare,
  computeSurgeMultiplier,
  FareCalculationOutput,
  VehicleType,
} from '../domain/fare-calculator.algorithm';

export interface EstimateFareInput {
  pickup: Point;
  dropoff: Point;
  waypoints?: Point[];
  vehicleType?: VehicleType;
  discountAmount?: number;
}

export interface EstimateFareOutput {
  route: {
    distanceInKm: number;
    durationInSeconds: number;
    overviewPolyline?: string;
  };
  fare: FareCalculationOutput;
  demand: {
    activeRequests: number;
    onlineDrivers: number;
  };
}

@Injectable()
export class EstimateFareUseCase {
  constructor(
    @Inject(ROUTING_PORT) private readonly routing: RoutingPort,
    @Inject(DEMAND_PORT) private readonly demand: DemandPort,
  ) {}

  async execute(input: EstimateFareInput): Promise<EstimateFareOutput> {
    if (!input.pickup || !input.dropoff) {
      throw new BadRequestException('مبدأ و مقصد الزامی هستند');
    }

    if (
      input.pickup.lat === input.dropoff.lat &&
      input.pickup.lng === input.dropoff.lng
    ) {
      throw new BadRequestException('مبدأ و مقصد نمی‌توانند یکسان باشند');
    }

    const isIran = (lat: number, lng: number) => {
      return lat >= 25 && lat <= 40 && lng >= 44 && lng <= 64;
    };

    if (!isIran(input.pickup.lat, input.pickup.lng)) {
      throw new BadRequestException('مختصات مبدأ خارج از محدوده‌ی ایران است');
    }

    if (!isIran(input.dropoff.lat, input.dropoff.lng)) {
      throw new BadRequestException('مختصات مقصد خارج از محدوده‌ی ایران است');
    }

    let route : { distanceInKm: number; durationInSeconds: number; overviewPolyline?: string } | null = null;
    try {
      route = await this.routing.getRoute(
        input.pickup,
        input.dropoff,
        input.waypoints,
      );
    } catch (error : any) {
      if (error.response?.status === 404) {
        throw new BadRequestException('مسیر پیدا نشد');
      }
      if (error.response?.status === 429) {
        throw new BadRequestException('تعداد درخواست‌ها بیش از حد مجاز است');
      }
      throw error;
    }

    if (!route || route.distanceInKm <= 0) {
      throw new BadRequestException('مسافت مسیر صفر است');
    }

    let demand = { activeRequests: 0, onlineDrivers: 0 };
    try {
      demand = await this.demand.getDemand(
        input.pickup.lat,
        input.pickup.lng,
        5,
      );
    } catch (error : any) {
      console.warn('Demand service unavailable, using default values');
    }

    const surge = computeSurgeMultiplier(
      Math.max(demand.activeRequests, 0),
      Math.max(demand.onlineDrivers, 1), 
    );

    const fare = calculateFare({
      distanceInKm: Math.max(route.distanceInKm, 0),
      durationInSeconds: Math.max(route.durationInSeconds, 0),
      vehicleType: input.vehicleType ?? 'ECONOMY',
      discountAmount: Math.max(input.discountAmount ?? 0, 0),
      surgeMultiplier: Math.max(surge, 1),
    });

    return {
      route: {
        distanceInKm: route.distanceInKm,
        durationInSeconds: route.durationInSeconds,
        overviewPolyline: route.overviewPolyline,
      },
      fare,
      demand: {
        activeRequests: demand.activeRequests,
        onlineDrivers: demand.onlineDrivers,
      },
    };
  }
}