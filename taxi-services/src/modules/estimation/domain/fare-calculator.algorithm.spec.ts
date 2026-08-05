import {
  calculateFare,
  computeSurgeMultiplier,
  BASE_FARE_TABLE,
  PER_KM_FEE,
  PER_MINUTE_FEE,
  SERVICE_FEE,
  VehicleType,
} from './fare-calculator.algorithm';

describe('fare-calculator.algorithm', () => {
  // ============================================================
  // calculateFare
  // ============================================================
  describe('calculateFare', () => {
    describe('basic fare calculation (no surge, no discount)', () => {
      it('calculates ECONOMY fare for a typical 10km / 30min ride', () => {
        const result = calculateFare({
          distanceInKm: 10,
          durationInSeconds: 30 * 60, // 1800s
          vehicleType: 'ECONOMY',
        });

        // baseFare=10000, distanceFee=10*20000=200000, timeFee=(1800/60)*15000=450000, serviceFee=25000
        // preSurgeSubtotal = 10000 + 200000 + 450000 + 25000 = 685000
        // surge=1, so subtotal=685000
        // discount=0, so finalAmount=685000
        expect(result.baseFare).toBe(BASE_FARE_TABLE.ECONOMY);
        expect(result.distanceFee).toBe(10 * PER_KM_FEE);
        expect(result.timeFee).toBe(Math.round((1800 / 60) * PER_MINUTE_FEE));
        expect(result.serviceFee).toBe(SERVICE_FEE);
        expect(result.surgeMultiplier).toBe(1.0);
        expect(result.subtotal).toBe(685000);
        expect(result.discountAmount).toBe(0);
        expect(result.finalAmount).toBe(685000);
        expect(result.currency).toBe('IRR');
      });

      it('calculates PREMIUM fare with higher base fare', () => {
        const result = calculateFare({
          distanceInKm: 5,
          durationInSeconds: 600,
          vehicleType: 'PREMIUM',
        });

        expect(result.baseFare).toBe(BASE_FARE_TABLE.PREMIUM); // 25000
        expect(result.baseFare).toBeGreaterThan(BASE_FARE_TABLE.ECONOMY);
      });

      it('uses ECONOMY base fare as fallback for unknown vehicle type', () => {
        const result = calculateFare({
          distanceInKm: 5,
          durationInSeconds: 600,
          vehicleType: 'UNKNOWN' as VehicleType,
        });

        expect(result.baseFare).toBe(BASE_FARE_TABLE.ECONOMY);
      });

      it('returns correct base fare for every vehicle type in the table', () => {
        const types: VehicleType[] = ['ECONOMY', 'PREMIUM', 'XL', 'BIKE', 'PET', 'LUXURY'];

        for (const v of types) {
          const result = calculateFare({
            distanceInKm: 1,
            durationInSeconds: 60,
            vehicleType: v,
          });
          expect(result.baseFare).toBe(BASE_FARE_TABLE[v]);
        }
      });
    });

    describe('distance and time edge cases', () => {
      it('handles zero distance and zero duration (minimum fare only)', () => {
        const result = calculateFare({
          distanceInKm: 0,
          durationInSeconds: 0,
          vehicleType: 'ECONOMY',
        });

        // baseFare=10000, distanceFee=0, timeFee=0, serviceFee=25000
        expect(result.distanceFee).toBe(0);
        expect(result.timeFee).toBe(0);
        expect(result.finalAmount).toBe(10000 + 0 + 0 + 25000); // 35000
      });

      it('treats negative distance as zero (defensive)', () => {
        const result = calculateFare({
          distanceInKm: -10,
          durationInSeconds: 600,
          vehicleType: 'ECONOMY',
        });

        expect(result.distanceFee).toBe(0);
      });

      it('treats negative duration as zero (defensive)', () => {
        const result = calculateFare({
          distanceInKm: 10,
          durationInSeconds: -600,
          vehicleType: 'ECONOMY',
        });

        expect(result.timeFee).toBe(0);
      });
    });

    describe('surge multiplier behavior', () => {
      it('applies surge multiplier of 1.5x to subtotal', () => {
        const result = calculateFare({
          distanceInKm: 10,
          durationInSeconds: 1800,
          vehicleType: 'ECONOMY',
          surgeMultiplier: 1.5,
        });

        // preSurgeSubtotal = 685000, surge=1.5 → subtotal = round(685000 * 1.5) = 1027500
        expect(result.surgeMultiplier).toBe(1.5);
        expect(result.subtotal).toBe(Math.round(685000 * 1.5));
        expect(result.finalAmount).toBe(Math.round(685000 * 1.5));
      });

      it('applies maximum surge of 2.0x', () => {
        const result = calculateFare({
          distanceInKm: 10,
          durationInSeconds: 1800,
          vehicleType: 'ECONOMY',
          surgeMultiplier: 2.0,
        });

        expect(result.subtotal).toBe(685000 * 2);
      });

      it('defaults to surge=1.0 when not provided', () => {
        const result = calculateFare({
          distanceInKm: 5,
          durationInSeconds: 600,
          vehicleType: 'ECONOMY',
        });

        expect(result.surgeMultiplier).toBe(1.0);
      });

      it('rounds surge-applied subtotal to nearest integer', () => {
        // 5 km, 1 minute, ECONOMY → 10000 + 5*20000 + 1*15000 + 25000 = 140000
        // surge=1.15 → 161000 (exact)
        const result = calculateFare({
          distanceInKm: 5,
          durationInSeconds: 60,
          vehicleType: 'ECONOMY',
          surgeMultiplier: 1.15,
        });

        expect(result.subtotal).toBe(Math.round(140000 * 1.15));
      });
    });

    describe('discount behavior', () => {
      it('applies discount to subtotal', () => {
        const result = calculateFare({
          distanceInKm: 10,
          durationInSeconds: 1800,
          vehicleType: 'ECONOMY',
          discountAmount: 50000,
        });

        expect(result.discountAmount).toBe(50000);
        expect(result.finalAmount).toBe(685000 - 50000); // 635000
      });

      it('clamps finalAmount to zero when discount exceeds subtotal', () => {
        const result = calculateFare({
          distanceInKm: 5,
          durationInSeconds: 600,
          vehicleType: 'ECONOMY',
          discountAmount: 1_000_000, // way more than subtotal
        });

        expect(result.finalAmount).toBe(0);
      });

      it('applies discount AFTER surge (not before)', () => {
        const result = calculateFare({
          distanceInKm: 10,
          durationInSeconds: 1800,
          vehicleType: 'ECONOMY',
          surgeMultiplier: 2.0,
          discountAmount: 50000,
        });

        // subtotal = 685000 * 2 = 1370000
        // final = 1370000 - 50000 = 1320000
        expect(result.subtotal).toBe(1370000);
        expect(result.finalAmount).toBe(1320000);
      });
    });

    describe('rounding', () => {
      it('rounds distanceFee to nearest integer', () => {
        const result = calculateFare({
          distanceInKm: 1.234, // 1.234 * 20000 = 24680
          durationInSeconds: 0,
          vehicleType: 'ECONOMY',
        });

        expect(result.distanceFee).toBe(Math.round(1.234 * PER_KM_FEE));
      });

      it('rounds timeFee to nearest integer', () => {
        const result = calculateFare({
          distanceInKm: 0,
          durationInSeconds: 90, // 1.5 min * 15000 = 22500
          vehicleType: 'ECONOMY',
        });

        expect(result.timeFee).toBe(Math.round((90 / 60) * PER_MINUTE_FEE));
      });
    });
  });

  // ============================================================
  // computeSurgeMultiplier
  // ============================================================
  describe('computeSurgeMultiplier', () => {
    describe('normal demand (no surge)', () => {
      it('returns 1.0 when there are no active requests', () => {
        expect(computeSurgeMultiplier(0, 10)).toBe(1.0);
      });

      it('returns 1.0 when active requests equals online drivers (ratio=1)', () => {
        expect(computeSurgeMultiplier(10, 10)).toBe(1.0);
      });

      it('returns 1.0 when active requests is less than online drivers', () => {
        expect(computeSurgeMultiplier(5, 10)).toBe(1.0);
        expect(computeSurgeMultiplier(1, 100)).toBe(1.0);
      });

      it('returns 1.0 when both values are zero (no demand, no drivers)', () => {
        expect(computeSurgeMultiplier(0, 0)).toBe(1.0);
      });
    });

    describe('moderate surge (1 < ratio ≤ 2)', () => {
      it('returns 1.5 when ratio is exactly 2', () => {
        // ratio=2, surge = 1.0 + (2-1)*0.5 = 1.5
        expect(computeSurgeMultiplier(20, 10)).toBe(1.5);
      });

      it('returns 1.25 when ratio is 1.5', () => {
        // ratio=1.5, surge = 1.0 + 0.5*0.5 = 1.25
        expect(computeSurgeMultiplier(15, 10)).toBe(1.25);
      });

      it('scales linearly between ratio=1 and ratio=2', () => {
        const ratio12 = computeSurgeMultiplier(12, 10); // ratio=1.2 → 1.1
        const ratio14 = computeSurgeMultiplier(14, 10); // ratio=1.4 → 1.2
        const ratio16 = computeSurgeMultiplier(16, 10); // ratio=1.6 → 1.3
        const ratio18 = computeSurgeMultiplier(18, 10); // ratio=1.8 → 1.4

        expect(ratio12).toBeCloseTo(1.1, 5);
        expect(ratio14).toBeCloseTo(1.2, 5);
        expect(ratio16).toBeCloseTo(1.3, 5);
        expect(ratio18).toBeCloseTo(1.4, 5);
      });
    });

    describe('high surge (ratio > 2)', () => {
      it('returns 1.5 + (ratio-2)*0.1 for ratio slightly above 2', () => {
        // ratio=2.5 → 1.5 + 0.5*0.1 = 1.55
        expect(computeSurgeMultiplier(25, 10)).toBeCloseTo(1.55, 5);
      });

      it('caps surge at 2.0 maximum', () => {
        // ratio=10 → 1.5 + 8*0.1 = 2.3, but capped at 2.0
        expect(computeSurgeMultiplier(100, 10)).toBe(2.0);
        expect(computeSurgeMultiplier(1000, 10)).toBe(2.0);
      });

      it('reaches exactly 2.0 when ratio = 7 (1.5 + 5*0.1)', () => {
        expect(computeSurgeMultiplier(70, 10)).toBe(2.0);
      });
    });

    describe('edge cases', () => {
      it('returns maximum surge (2.0) when there are no online drivers but requests exist', () => {
        expect(computeSurgeMultiplier(10, 0)).toBe(2.0);
        expect(computeSurgeMultiplier(1, 0)).toBe(2.0);
      });

      it('handles negative active requests gracefully (defensive)', () => {
        expect(computeSurgeMultiplier(-5, 10)).toBe(1.0);
      });

      it('handles negative online drivers gracefully (defensive)', () => {
        expect(computeSurgeMultiplier(10, -5)).toBe(2.0);
      });

      it('handles both negative (defensive)', () => {
        expect(computeSurgeMultiplier(-5, -5)).toBe(2.0);
      });
    });

    describe('monotonicity', () => {
      it('surge multiplier increases as ratio increases (with fixed onlineDrivers)', () => {
        const drivers = 10;
        let prevSurge = 1.0;
        for (let requests = 5; requests <= 100; requests += 5) {
          const surge = computeSurgeMultiplier(requests, drivers);
          expect(surge).toBeGreaterThanOrEqual(prevSurge);
          prevSurge = surge;
        }
      });
    });
  });
});
