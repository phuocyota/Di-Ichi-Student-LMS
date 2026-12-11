import { useEffect, useState } from 'react';
import { remainingSeconds } from './useLiveState.js';

export function useCountdown(endsAt, clock) {
  const [, setTick] = useState(0);
  const remaining = remainingSeconds(endsAt, clock);
  const running = remaining !== null && remaining > 0;
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setTick((tick) => tick + 1), 200);
    return () => clearInterval(id);
  }, [endsAt, clock, running]);
  return remaining;
}

export function formatCountdown(seconds) {
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}
