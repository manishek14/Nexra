export const DRIVER_NOTIFICATION_PORT = Symbol('DRIVER_NOTIFICATION_PORT');

export interface RideOffer {
  rideId: string;
  riderId: number;
  pickup: { lat: number; lng: number; address: string };
  dropoff: { lat: number; lng: number; address: string };
  estimatedFare: number;
  estimatedDistanceKm: number;
  estimatedDurationSeconds: number;
  vehicleType?: string;
  expiresAt: number;
}

export interface DriverNotificationPort {
  sendRideOffer(driverId: string, offer: RideOffer): Promise<void>;

  broadcastRideOffer(driverIds: string[], offer: RideOffer): Promise<void>;

  notifyOfferClosed(driverIds: string[], rideId: string, acceptedByDriverId?: string): Promise<void>;
}
