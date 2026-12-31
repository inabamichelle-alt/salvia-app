/**
 * Today's statuses follow the demo clock (SDD §10.5).
 *
 * The seed and every clock change run `syncTodayStatuses`:
 * - Back in time: status changes recorded after the new time are undone (rewound from
 *   the visit's history), so a visit that hasn't happened yet is booked again.
 * - Forward in time: visits move forward to the status that fits the new time, never
 *   backwards, and each step is added to the history. A status set by hand is the
 *   practice's call: the clock never moves it on (an early arrival waits until someone
 *   starts the consultation).
 * Past and future days, cancelled visits and visits with a paid or reimbursed invoice are
 * never touched, so existing invoices and history stay valid.
 */
import { addMinutes } from 'date-fns';
import { dayKey } from '@/shared/lib/format';
import { isCancelled, isFutureDay } from './transitions';
import type {
  Appointment,
  AppointmentHistoryEntry,
  AppointmentStatus,
  DbData,
  Invoice,
} from './types';

/** History wording of each status change. */
export const STATUS_EVENTS: Partial<Record<AppointmentStatus, string>> = {
  arrived: 'Marked as arrived',
  in_consultation: 'Consultation started',
  done: 'Marked as done',
  no_show: 'Marked as no-show',
  cancelled_patient: 'Cancelled by patient',
  cancelled_practice: 'Cancelled by practice',
};

type Progress = 'booked' | 'arrived' | 'in_consultation' | 'done' | 'no_show';
const RANK: Record<Progress, number> = {
  booked: 0,
  arrived: 1,
  in_consultation: 2,
  done: 3,
  no_show: 3,
};
const STEPS = ['arrived', 'in_consultation', 'done'] as const;

/** Status an "arrived / started / done / no-show" history entry leads to. */
const EVENT_STATUS = new Map<string, Progress>(
  (['arrived', 'in_consultation', 'done', 'no_show'] as const).map((s) => [STATUS_EVENTS[s]!, s]),
);

/** Stable per-id number in [0, 1): decides no-shows and arrival times for today. */
export function fateOf(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}

/**
 * Status that fits the clock for an appointment taking place today. Nothing has happened
 * to a visit that starts later than `now`: it stays booked (an early arrival is only ever
 * set by hand). Once it has started: arrived (still in the waiting room for its first
 * minutes) or in consultation; once it has ended: done, or about 8% no-show.
 */
export function statusForTime(
  a: Pick<Appointment, 'id' | 'start' | 'end' | 'status'>,
  now: Date,
): { status: AppointmentStatus; arrivedAt?: string } {
  if (isCancelled(a.status)) return { status: a.status };
  const s = Date.parse(a.start);
  const e = Date.parse(a.end);
  const t = now.getTime();
  if (t < s) return { status: 'booked' };
  const fate = fateOf(a.id);
  const arrivedAt = new Date(s - (4 + fate * 10) * 60_000).toISOString();
  if (t >= e) return fate < 0.08 ? { status: 'no_show' } : { status: 'done', arrivedAt };
  // Up to 10 minutes' wait after the start time, depending on the visit.
  if (t < s + fate * 10 * 60_000) return { status: 'arrived', arrivedAt };
  return { status: 'in_consultation', arrivedAt };
}

const isProgress = (s: AppointmentStatus): s is Progress => s in RANK;

/** Undo the status changes recorded after `now`. */
function rewind(a: Appointment, now: Date): Appointment {
  const t = now.toISOString();
  const isLater = (e: AppointmentHistoryEntry) => EVENT_STATUS.has(e.event) && e.at > t;
  if (!a.history.some(isLater)) return a;
  const history = a.history.filter((e) => !isLater(e));
  const last = [...history].reverse().find((e) => EVENT_STATUS.has(e.event));
  const status: Progress = last ? EVENT_STATUS.get(last.event)! : 'booked';
  const next: Appointment = { ...a, status, history };
  if (status === 'booked' || (next.arrivedAt && next.arrivedAt > t)) delete next.arrivedAt;
  return next;
}

/** Move forward to the status that fits `now`, adding each step to the history. */
function advance(a: Appointment, now: Date): Appointment {
  if (!isProgress(a.status) || a.status === 'done' || a.status === 'no_show') return a;
  const lastStep = [...a.history].reverse().find((e) => EVENT_STATUS.has(e.event));
  if (lastStep && !lastStep.auto) return a;
  const target = statusForTime(a, now);
  let goal = target.status as Progress;
  // Only a booked visit can become a no-show: someone who came in is seen.
  if (goal === 'no_show' && a.status !== 'booked') goal = 'done';
  if (RANK[goal] <= RANK[a.status]) return a;

  const t = now.getTime();
  const lastAt = a.history.reduce((m, e) => Math.max(m, Date.parse(e.at)), 0);
  const stamp = (candidate: number) => new Date(Math.min(t, Math.max(candidate, lastAt)));
  const entry = (status: Progress, at: Date): AppointmentHistoryEntry => ({
    at: at.toISOString(),
    event: STATUS_EVENTS[status]!,
    by: 'practice',
    auto: true,
  });
  const next: Appointment = { ...a, status: goal, history: [...a.history] };

  if (goal === 'no_show') {
    const at = stamp(addMinutes(new Date(a.start), 15).getTime());
    next.history.push(entry('no_show', at));
    return next;
  }
  let at = 0;
  for (const step of STEPS.slice(RANK[a.status], RANK[goal])) {
    const candidate =
      step === 'arrived'
        ? Date.parse(target.arrivedAt ?? a.start)
        : step === 'in_consultation'
          ? Date.parse(a.start)
          : Date.parse(a.end);
    const when = stamp(Math.max(candidate, at));
    at = when.getTime();
    if (step === 'arrived' && !next.arrivedAt) next.arrivedAt = when.toISOString();
    next.history.push(entry(step, when));
  }
  return next;
}

/**
 * Bring today's appointments in line with the clock (seed, "Jump to time", "Use real
 * time"). Returns the same array when nothing changes.
 */
export function syncTodayStatuses(
  appointments: Appointment[],
  invoices: Pick<Invoice, 'appointmentId' | 'status'>[],
  now: Date,
): Appointment[] {
  const today = dayKey(now);
  const settled = new Set(
    invoices.filter((i) => i.status !== 'pending').map((i) => i.appointmentId),
  );
  let changed = false;
  const next = appointments.map((a) => {
    if (dayKey(a.start) !== today || isCancelled(a.status) || settled.has(a.id)) return a;
    const updated = advance(rewind(a, now), now);
    if (updated !== a) changed = true;
    return updated;
  });
  return changed ? next : appointments;
}

/** History entries that only make sense once a visit has happened. */
const isVisitEvent = (e: AppointmentHistoryEntry) =>
  EVENT_STATUS.has(e.event) || e.event.startsWith('Invoice paid');

/**
 * Repairs saved data against the rules (store migration, SDD §10.5): an appointment on a
 * future day is booked (or cancelled), and one later today can at most be Arrived. What
 * depended on the visit having happened goes with it: its arrival time, its status
 * history, its invoice (whatever its status) and the invoice document shared from it.
 */
export function repairStatuses<T extends Pick<DbData, 'appointments' | 'invoices' | 'documents'>>(
  db: T,
  now: Date,
): T {
  const t = now.toISOString();
  const reset = new Set<string>();
  const appointments = db.appointments.map((a) => {
    if (isCancelled(a.status) || a.status === 'booked') return a;
    let status: AppointmentStatus | null = null;
    if (isFutureDay(a, now)) status = 'booked';
    else if (a.start > t && a.status !== 'arrived')
      status = a.arrivedAt && a.arrivedAt <= t ? 'arrived' : 'booked';
    if (!status) return a;
    reset.add(a.id);
    const next: Appointment = {
      ...a,
      status,
      history: a.history.filter((e) =>
        status === 'arrived'
          ? !isVisitEvent(e) || e.event === STATUS_EVENTS.arrived
          : !isVisitEvent(e),
      ),
    };
    if (status === 'booked') delete next.arrivedAt;
    return next;
  });
  if (!reset.size) return db;
  const dropped = db.invoices.filter((i) => reset.has(i.appointmentId));
  const droppedDocs = new Set(dropped.map((i) => i.documentId).filter(Boolean));
  return {
    ...db,
    appointments,
    invoices: db.invoices.filter((i) => !reset.has(i.appointmentId)),
    documents: db.documents.filter((d) => !droppedDocs.has(d.id)),
  };
}

/**
 * Saved data from before version 6 has no `auto` flag: today's status steps there were
 * almost all set by the clock (the seed or a time jump), so they are flagged as such and
 * the clock keeps moving those visits on.
 */
export function flagClockSteps(appointments: Appointment[], now: Date): Appointment[] {
  const today = dayKey(now);
  return appointments.map((a) =>
    dayKey(a.start) === today && a.history.some((e) => EVENT_STATUS.has(e.event) && !e.auto)
      ? {
          ...a,
          history: a.history.map((e) => (EVENT_STATUS.has(e.event) ? { ...e, auto: true } : e)),
        }
      : a,
  );
}
