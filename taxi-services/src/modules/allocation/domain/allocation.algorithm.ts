
export interface AcceptAttempt {
  rideId: string;
  driverId: string;
  acceptedAt: number; 
}

export interface AcceptResult {
  winner: boolean;
  winningDriverId: string;
  losersToNotify: string[];
}

export function decideWinner(attempts: AcceptAttempt[]): AcceptResult | null {
  if (attempts.length === 0) return null;

  const sorted = [...attempts].sort((a, b) => {
    if (a.acceptedAt !== b.acceptedAt) return a.acceptedAt - b.acceptedAt;
    return a.driverId.localeCompare(b.driverId);
  });

  const winner = sorted[0];
  const losers = sorted.slice(1).map((a) => a.driverId);

  return {
    winner: true,
    winningDriverId: winner.driverId,
    losersToNotify: losers,
  };
}
