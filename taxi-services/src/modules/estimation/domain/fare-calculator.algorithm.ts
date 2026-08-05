export type VehicleType = 'ECONOMY' | 'PREMIUM' | 'XL' | 'BIKE' | 'PET' | 'LUXURY';

export const BASE_FARE_TABLE: Record<VehicleType, number> = {
  ECONOMY: 10_000,
  PREMIUM: 25_000,
  XL: 35_000,
  BIKE: 5_000,
  PET: 15_000,
  LUXURY: 50_000,
};

export const PER_KM_FEE = 20_000;
export const PER_MINUTE_FEE = 15_000;
export const SERVICE_FEE = 25_000;

export type SurgeMultiplier = number;

export interface FareCalculationInput {
  distanceInKm: number;
  durationInSeconds: number;
  vehicleType: VehicleType;
  discountAmount?: number;
  surgeMultiplier?: SurgeMultiplier;
}

export interface FareCalculationOutput {
  baseFare: number;
  distanceFee: number;
  timeFee: number;
  serviceFee: number;
  surgeMultiplier: SurgeMultiplier;
  subtotal: number; 
  discountAmount: number;
  finalAmount: number; 
  currency: 'IRR';
}

export function calculateFare(input: FareCalculationInput): FareCalculationOutput {
  const baseFare = BASE_FARE_TABLE[input.vehicleType] ?? BASE_FARE_TABLE.ECONOMY;
  const surge = input.surgeMultiplier ?? 1.0;
  const discount = input.discountAmount ?? 0;

  const distanceFee = Math.max(0, input.distanceInKm) * PER_KM_FEE;
  const timeFee = (Math.max(0, input.durationInSeconds) / 60) * PER_MINUTE_FEE;

  const preSurgeSubtotal = baseFare + distanceFee + timeFee + SERVICE_FEE;
  const subtotal = Math.round(preSurgeSubtotal * surge);

  const finalAmount = Math.max(0, subtotal - discount);

  return {
    baseFare,
    distanceFee: Math.round(distanceFee),
    timeFee: Math.round(timeFee),
    serviceFee: SERVICE_FEE,
    surgeMultiplier: surge,
    subtotal,
    discountAmount: discount,
    finalAmount,
    currency: 'IRR',
  };
}

export function computeSurgeMultiplier(activeRequests: number, onlineDrivers: number): SurgeMultiplier {
  if (onlineDrivers <= 0) return 2.0;
  if (activeRequests <= 0) return 1.0;

  const ratio = activeRequests / onlineDrivers;

  if (ratio <= 1) return 1.0;
  if (ratio <= 2) return 1.0 + (ratio - 1) * 0.5;

  return Math.min(2.0, 1.5 + (ratio - 2) * 0.1);
}
