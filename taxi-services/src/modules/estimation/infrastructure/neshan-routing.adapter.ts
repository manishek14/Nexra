import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RoutingPort, RouteInfo, Point } from '../domain/ports/routing.port';
import axios, { AxiosInstance } from 'axios';


@Injectable()
export class NeshanRoutingAdapter implements RoutingPort {
  private readonly axiosClient: AxiosInstance;
  private readonly apiKey: string;
  private readonly baseUrl = 'https://api.neshan.org';

  constructor(private readonly config: ConfigService) {
    this.apiKey = this.config.get<string>('NESHAN_API_KEY');
    if (!this.apiKey) {
      console.warn('NESHAN_API_KEY تنظیم نشده — مسیریابی واقعی کار نخواهد کرد');
    }
    this.axiosClient = axios.create({
      baseURL: this.baseUrl,
      timeout: 10_000,
      headers: {
        'Api-Key': this.apiKey,
        Accept: 'application/json',
      },
    });
  }

  async getRoute(origin: Point, destination: Point, waypoints?: Point[]): Promise<RouteInfo> {
    this.assertValidPoint(origin, 'مبدا');
    this.assertValidPoint(destination, 'مقصد');

    if (!this.apiKey) {
      console.warn('استفاده از haversine به‌عنوان fallback چون NESHAN_API_KEY تنظیم نشده');
      return this.haversineFallback(origin, destination);
    }

    try {
      const originStr = `${origin.lat},${origin.lng}`;
      const destinationStr = `${destination.lat},${destination.lng}`;
      const response = await this.axiosClient.get('/v2/direction', {
        params: {
          origin: originStr,
          destination: destinationStr,
        },
      });

      const routes = response.data?.routes;
      if (!routes || routes.length === 0) {
        throw new Error('هیچ مسیری از API نِشان برگشت داده نشد');
      }

      const firstRoute = routes[0];
      const legs = firstRoute.legs ?? [];
      let totalDistanceMeters = 0;
      let totalDurationSeconds = 0;

      for (const leg of legs) {
        totalDistanceMeters += leg.distance?.value ?? 0;
        totalDurationSeconds += leg.duration?.value ?? 0;
      }

      return {
        distanceInKm: totalDistanceMeters / 1000,
        durationInSeconds: totalDurationSeconds,
        overviewPolyline: firstRoute.overview_polyline?.points,
      };
    } catch (err: any) {
      console.error(`Neshan API call failed: ${err?.message ?? err}`);
      return this.haversineFallback(origin, destination);
    }
  }

  private haversineFallback(origin: Point, destination: Point): RouteInfo {
    const R = 6371;
    const toRad = (deg: number) => (deg * Math.PI) / 180;

    const dLat = toRad(destination.lat - origin.lat);
    const dLng = toRad(destination.lng - origin.lng);

    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(origin.lat)) * Math.cos(toRad(destination.lat)) * Math.sin(dLng / 2) ** 2;

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distanceInKm = R * c;

    const durationInSeconds = Math.round(distanceInKm * 120);

    return {
      distanceInKm,
      durationInSeconds,
    };
  }

  private assertValidPoint(point: Point | undefined, label: string): asserts point is Point {
    if (!point || typeof point.lat !== 'number' || typeof point.lng !== 'number') {
      throw new BadRequestException(`نقطه‌ی ${label} نامعتبر است — lat و lng الزامی هستند`);
    }
  }
}
