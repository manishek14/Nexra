export const ALLOCATION_PORT = Symbol('ALLOCATION_PORT');

export interface AllocationPort {

  tryAcquireRide(
    rideId: string,
    driverId: string,
    offerExpiresAt: number,
  ): Promise<'WINNER' | 'ALREADY_ALLOCATED'>;

  getWinnerDriverId(rideId: string): Promise<string | null>;

  releaseAllocation(rideId: string): Promise<void>;

  recordOfferedDrivers(rideId: string, driverIds: string[], ttlSeconds: number): Promise<void>;

  getOfferedDrivers(rideId: string): Promise<string[]>;
}
