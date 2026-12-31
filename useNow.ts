import { useEffect, useState } from 'react';
import { now } from '@/shared/data/clock';
import { useDb } from '@/shared/data/store';

/**
 * The demo clock's current time, refreshed every `intervalMs` and whenever the
 * Demo panel sets another time (in this tab or another one). Use it for anything on
 * screen that depends on the time: the agenda's now-line, waiting times, greetings.
 */
export function useNow(intervalMs = 30_000): Date {
  const clock = useDb((s) => s.demo.clock);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  // Recomputed on each tick and when the clock setting changes.
  const [value, setValue] = useState(() => now());
  const [seen, setSeen] = useState({ tick, clock });
  if (seen.tick !== tick || seen.clock !== clock) {
    setSeen({ tick, clock });
    setValue(now());
  }
  return value;
}
