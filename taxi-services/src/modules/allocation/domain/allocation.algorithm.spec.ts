import { decideWinner, AcceptAttempt } from './allocation.algorithm';

describe('allocation.algorithm', () => {
  describe('decideWinner', () => {
    describe('empty input', () => {
      it('returns null for an empty array of attempts', () => {
        expect(decideWinner([])).toBeNull();
      });
    });

    describe('single attempt', () => {
      it('declares the only attempt as winner with no losers', () => {
        const attempts: AcceptAttempt[] = [
          { rideId: 'ride-1', driverId: 'driver-1', acceptedAt: 1000 },
        ];

        const result = decideWinner(attempts);

        expect(result).not.toBeNull();
        expect(result!.winner).toBe(true);
        expect(result!.winningDriverId).toBe('driver-1');
        expect(result!.losersToNotify).toEqual([]);
      });
    });

    describe('multiple attempts with different timestamps', () => {
      it('declares the earliest attempt as winner', () => {
        const attempts: AcceptAttempt[] = [
          { rideId: 'ride-1', driverId: 'driver-2', acceptedAt: 2000 },
          { rideId: 'ride-1', driverId: 'driver-1', acceptedAt: 1000 },
          { rideId: 'ride-1', driverId: 'driver-3', acceptedAt: 3000 },
        ];

        const result = decideWinner(attempts);

        expect(result!.winningDriverId).toBe('driver-1');
        expect(result!.losersToNotify).toEqual(['driver-2', 'driver-3']);
      });

      it('keeps losers in order of their acceptedAt time', () => {
        const attempts: AcceptAttempt[] = [
          { rideId: 'ride-1', driverId: 'driver-3', acceptedAt: 9000 },
          { rideId: 'ride-1', driverId: 'driver-1', acceptedAt: 1000 },
          { rideId: 'ride-1', driverId: 'driver-2', acceptedAt: 5000 },
        ];

        const result = decideWinner(attempts);

        expect(result!.winningDriverId).toBe('driver-1');
        // Losers ordered by acceptedAt: driver-2 (5000), driver-3 (9000)
        expect(result!.losersToNotify).toEqual(['driver-2', 'driver-3']);
      });
    });

    describe('timestamp ties (same acceptedAt)', () => {
      it('breaks ties by driverId (lexicographic)', () => {
        const attempts: AcceptAttempt[] = [
          { rideId: 'ride-1', driverId: 'driver-B', acceptedAt: 1000 },
          { rideId: 'ride-1', driverId: 'driver-A', acceptedAt: 1000 },
        ];

        const result = decideWinner(attempts);

        expect(result!.winningDriverId).toBe('driver-A');
        expect(result!.losersToNotify).toEqual(['driver-B']);
      });

      it('breaks ties deterministically across multiple drivers', () => {
        const attempts: AcceptAttempt[] = [
          { rideId: 'ride-1', driverId: 'driver-C', acceptedAt: 5000 },
          { rideId: 'ride-1', driverId: 'driver-A', acceptedAt: 5000 },
          { rideId: 'ride-1', driverId: 'driver-B', acceptedAt: 5000 },
        ];

        const result = decideWinner(attempts);

        expect(result!.winningDriverId).toBe('driver-A');
        expect(result!.losersToNotify).toEqual(['driver-B', 'driver-C']);
      });
    });

    describe('idempotency', () => {
      it('does not mutate the input array', () => {
        const attempts: AcceptAttempt[] = [
          { rideId: 'ride-1', driverId: 'driver-2', acceptedAt: 2000 },
          { rideId: 'ride-1', driverId: 'driver-1', acceptedAt: 1000 },
        ];
        const original = [...attempts];

        decideWinner(attempts);

        expect(attempts).toEqual(original);
      });

      it('produces same result for same input (deterministic)', () => {
        const attempts: AcceptAttempt[] = [
          { rideId: 'ride-1', driverId: 'driver-3', acceptedAt: 3000 },
          { rideId: 'ride-1', driverId: 'driver-1', acceptedAt: 1000 },
          { rideId: 'ride-1', driverId: 'driver-2', acceptedAt: 2000 },
        ];

        const r1 = decideWinner(attempts);
        const r2 = decideWinner(attempts);

        expect(r1).toEqual(r2);
      });
    });

    describe('result structure', () => {
      it('always returns winner=true in the result (caller decides atomicity)', () => {
        const attempts: AcceptAttempt[] = [
          { rideId: 'ride-1', driverId: 'driver-1', acceptedAt: 1000 },
        ];

        const result = decideWinner(attempts);

        expect(result!.winner).toBe(true);
      });

      it('winner is always the first sorted entry', () => {
        const attempts: AcceptAttempt[] = [
          { rideId: 'ride-1', driverId: 'driver-9', acceptedAt: 9999 },
          { rideId: 'ride-1', driverId: 'driver-1', acceptedAt: 1 },
          { rideId: 'ride-1', driverId: 'driver-5', acceptedAt: 5000 },
        ];

        const result = decideWinner(attempts);

        // driver-1 should be winner (earliest timestamp)
        expect(result!.winningDriverId).toBe('driver-1');
        // all others should be losers
        expect(result!.losersToNotify).toHaveLength(2);
        expect(result!.losersToNotify).not.toContain('driver-1');
      });
    });
  });
});
