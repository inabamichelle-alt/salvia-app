/**
 * Slot generation and conflict detection (SDD §10.5).
 * Pure functions over the database: used by the seed, the store, both apps and the tests.
 *
 * available slots = weekly hours ∩ booking window ∩ min notice
 *                   − existing non-cancelled appointments − time blocks
 * step = visit type duration; nothing when online booking is off.
 */
import { addDays, addMinutes, getISODay, startOfDay } from 'date-fns';
import type {
  Appointment,
  AppointmentStatus,
  DbData,
  ID,
  TimeBlock,
  TimeRange,
  Weekday,
} from './types';

export type SlotSource = Pick<
  DbData,
  'practitioners' | 'visitTypes' | 'weeklyHours' | 'timeBlocks' | 'bookingSettings' | 'appointments'
>;

export type ConflictSource = Pick<DbData, 'appointments' | 'timeBlocks'>;

const CANCELLED: AppointmentStatus[] = ['cancelled_patient', 'cancelled_practice'];

/** Cancelled appointments free their slot; every other status keeps it. */
export const isBlockingAppointment = (a: Pick<Appointment, 'status'>) =>
  !CANCELLED.includes(a.status);

/** Half-open interval overlap: [aStart, aEnd) ∩ [bStart, bEnd). Touching edges do not overlap. */
export function overlaps(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd;
}

/** "08:30" on the given local day. */
export function timeOnDay(day: Date, hhmm: string): Date {
  const [h, m] = hhmm.split(':').map(Number);
  const d = startOfDay(day);
  d.setHours(h ?? 0, m ?? 0, 0, 0);
  return d;
}

export function rangesFor(
  db: Pick<DbData, 'weeklyHours'>,
  practitionerId: ID,
  day: Date,
): TimeRange[] {
  const weekday = getISODay(day) as Weekday;
  return (
    db.weeklyHours.find((w) => w.practitionerId === practitionerId && w.weekday === weekday)
      ?.ranges ?? []
  );
}

export interface ConflictQuery {
  practitionerId: ID;
  start: Date | string;
  end: Date | string;
  /** Ignore this appointment (when rescheduling it). */
  excludeAppointmentId?: ID;
}

export interface Conflicts {
  appointments: Appointment[];
  blocks: TimeBlock[];
}

const ms = (d: Date | string) => (typeof d === 'string' ? Date.parse(d) : d.getTime());

/** Everything that overlaps the requested time for this practitioner. Used by both apps. */
export function findConflicts(db: ConflictSource, q: ConflictQuery): Conflicts {
  const s = ms(q.start);
  const e = ms(q.end);
  return {
    appointments: db.appointments.filter(
      (a) =>
        a.practitionerId === q.practitionerId &&
        a.id !== q.excludeAppointmentId &&
        isBlockingAppointment(a) &&
        overlaps(s, e, Date.parse(a.start), Date.parse(a.end)),
    ),
    blocks: db.timeBlocks.filter(
      (b) =>
        b.practitionerId === q.practitionerId &&
        overlaps(s, e, Date.parse(b.start), Date.parse(b.end)),
    ),
  };
}

export const hasConflict = (db: ConflictSource, q: ConflictQuery) => {
  const c = findConflicts(db, q);
  return c.appointments.length > 0 || c.blocks.length > 0;
};

/** True when [start, end) sits entirely inside one of the practitioner's opening ranges that day. */
export function isWithinOpeningHours(
  db: Pick<DbData, 'weeklyHours'>,
  practitionerId: ID,
  start: Date | string,
  end: Date | string,
): boolean {
  const s = new Date(ms(start));
  const e = ms(end);
  return rangesFor(db, practitionerId, s).some(
    (r) => s.getTime() >= timeOnDay(s, r.start).getTime() && e <= timeOnDay(s, r.end).getTime(),
  );
}

export interface SlotQuery {
  practitionerId: ID;
  visitTypeId: ID;
  /** Inclusive lower bound (any time; usually a day start). */
  from: Date;
  /** Exclusive upper bound. */
  to: Date;
  now: Date;
}

/** The booking window for a practitioner: [now + min notice, end of the last bookable day). */
export function bookingWindow(
  db: Pick<DbData, 'practitioners' | 'bookingSettings'>,
  practitionerId: ID,
  now: Date,
) {
  const practitioner = db.practitioners.find((p) => p.id === practitionerId);
  const settings =
    practitioner && db.bookingSettings.find((s) => s.practiceId === practitioner.practiceId);
  if (!settings) return null;
  return {
    enabled: settings.onlineBookingEnabled,
    earliest: now.getTime() + settings.minNoticeHours * 3_600_000,
    // Day 0 is today; the window covers today plus bookingWindowDays days.
    latest: addDays(startOfDay(now), settings.bookingWindowDays + 1).getTime(),
  };
}

/** Bookable start times, in order. */
export function generateSlots(db: SlotSource, q: SlotQuery): Date[] {
  const window = bookingWindow(db, q.practitionerId, q.now);
  if (!window || !window.enabled) return [];
  const visitType = db.visitTypes.find((v) => v.id === q.visitTypeId);
  if (!visitType || !visitType.active || visitType.practitionerId !== q.practitionerId) return [];

  const duration = visitType.durationMin;
  const lower = Math.max(q.from.getTime(), window.earliest);
  const upper = Math.min(q.to.getTime(), window.latest);
  if (lower >= upper) return [];

  // Pre-filter busy intervals for speed.
  const busy: Array<[number, number]> = [
    ...db.appointments
      .filter((a) => a.practitionerId === q.practitionerId && isBlockingAppointment(a))
      .map((a) => [Date.parse(a.start), Date.parse(a.end)] as [number, number]),
    ...db.timeBlocks
      .filter((b) => b.practitionerId === q.practitionerId)
      .map((b) => [Date.parse(b.start), Date.parse(b.end)] as [number, number]),
  ].filter(([s, e]) => e > lower && s < upper);

  const slots: Date[] = [];
  for (let day = startOfDay(new Date(lower)); day.getTime() < upper; day = addDays(day, 1)) {
    for (const range of rangesFor(db, q.practitionerId, day)) {
      const rangeEnd = timeOnDay(day, range.end).getTime();
      for (let t = timeOnDay(day, range.start); ; t = addMinutes(t, duration)) {
        const s = t.getTime();
        const e = s + duration * 60_000;
        if (e > rangeEnd) break;
        if (s < lower || e > upper) continue;
        if (busy.some(([bs, be]) => overlaps(s, e, bs, be))) continue;
        slots.push(t);
      }
    }
  }
  return slots;
}

/** First bookable slot from `from` within `days` days, or null. */
export function nextAvailableSlot(
  db: SlotSource,
  q: Omit<SlotQuery, 'to'> & { days?: number },
): Date | null {
  return generateSlots(db, { ...q, to: addDays(startOfDay(q.from), q.days ?? 60) })[0] ?? null;
}
