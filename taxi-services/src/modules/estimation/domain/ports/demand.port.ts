export const DEMAND_PORT = Symbol('DEMAND_PORT');

export interface DemandSnapshot {
  activeRequests: number;
  onlineDrivers: number;
}

export interface DemandPort {
  getDemand(lat: number, lng: number, radiusKm: number): Promise<DemandSnapshot>;
}
