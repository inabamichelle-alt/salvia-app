/**
 * Demo clock: the single source of "now" for both apps and the data layer (SDD §10.5).
 *
 * In demo mode the clock starts at a chosen time of day on the real current date and
 * then runs forward in real time, so waiting-room timers keep counting. "Use real time"
 * switches back to the device clock. The setting is stored with the data, so every tab
 * shares it; fresh data, "Reset all data" and a new day start it at 08:30 again.
 *
 * Every time-based rule reads `now()`, never `new Date()`.
 */
import type { DemoClock } from './types';

/** Minutes after midnight, e.g. 8 * 60 + 30 for 08:30. */
export const DEFAULT_DEMO_MINUTES = 8 * 60 + 30;

/** The Demo panel's quick jumps. */
export const CLOCK_PRESETS = {
  morning: 8 * 60 + 30,
  midday: 12 * 60 + 30,
  afternoon: 16 * 60 + 30,
  evening: 19 * 60,
} as const;
export type ClockPreset = keyof typeof CLOCK_PRESETS;

export const demoClockAt = (minutes: number, setAt = Date.now()): DemoClock => ({
  mode: 'demo',
  minutes,
  setAt,
});

export const realClock = (): DemoClock => ({ mode: 'real' });

export const defaultClock = () => demoClockAt(DEFAULT_DEMO_MINUTES);

/** Shape check for a clock read from storage. */
export function isClock(value: unknown): value is DemoClock {
  if (!value || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  if (v.mode === 'real') return true;
  return (
    v.mode === 'demo' &&
    typeof v.minutes === 'number' &&
    v.minutes >= 0 &&
    v.minutes < 24 * 60 &&
    typeof v.setAt === 'number'
  );
}

let clock: DemoClock = defaultClock();

export function setClock(next: DemoClock) {
  clock = next;
}

export const getClock = () => clock;

/** The time a clock shows at the real moment `realMs`. */
export function timeOn(c: DemoClock, realMs = Date.now()): Date {
  if (c.mode === 'real') return new Date(realMs);
  const d = new Date(realMs);
  // setHours rather than adding milliseconds, so daylight-saving days stay right.
  d.setHours(Math.floor(c.minutes / 60), c.minutes % 60, 0, 0);
  return new Date(d.getTime() + Math.max(0, realMs - c.setAt));
}

/** Current demo time. */
export const now = (): Date => timeOn(clock);

/** "08:30" for a number of minutes after midnight. */
export const hhmm = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

/** Minutes after midnight for "08:30", or null when it isn't a valid time. */
export function parseHhmm(value: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return h * 60 + min;
}
