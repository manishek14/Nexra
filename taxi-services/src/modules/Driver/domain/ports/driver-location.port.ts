export const DRIVER_LOCATION_PORT = Symbol('DRIVER_LOCATION_PORT');

export interface NearbyDriver {
  driverId: string;
  userId: number;
  distanceKm: number;
  lat: number;
  lng: number;
}

export interface DriverLocationPort {
  updateLocation(driverId: string, userId: number, lat: number, lng: number): Promise<void>;

  removeDriver(driverId: string): Promise<void>;

  findNearby(lat: number, lng: number, radiusKm: number, limit?: number): Promise<NearbyDriver[]>;

  getLocation(driverId: string): Promise<{ lat: number; lng: number } | null>;
}
