/**
 * Appointment status rules (SDD §10.5):
 * booked → arrived (any time on the day: patients often come early)
 * arrived → in_consultation (once the start time is reached) → done
 * booked → no_show (only after the start time)
 * any status that is not done (and not already cancelled) → cancelled_*
 * Arrived, In consultation, Done and No-show only on the day of the appointment or
 * later: an appointment on a future day can only be cancelled or moved.
 * Invalid transitions are disabled in the UI, not hidden.
 */
import { dayKey } from '@/shared/lib/format';
import type { Appointment, AppointmentStatus } from './types';

export type TransitionReason = 'invalid_transition' | 'too_early' | 'future_day';

/** Statuses that say the visit is happening or has happened. */
export const VISIT_STATUSES: AppointmentStatus[] = [
  'arrived',
  'in_consultation',
  'done',
  'no_show',
];

/** True when the appointment is on a later calendar day than `now`. */
export const isFutureDay = (appointment: Pick<Appointment, 'start'>, now: Date) =>
  dayKey(appointment.start) > dayKey(now);

const forward: Partial<Record<AppointmentStatus, AppointmentStatus>> = {
  booked: 'arrived',
  arrived: 'in_consultation',
  in_consultation: 'done',
};

export const isCancelled = (s: AppointmentStatus) =>
  s === 'cancelled_patient' || s === 'cancelled_practice';

export function checkTransition(
  appointment: Pick<Appointment, 'status' | 'start'>,
  to: AppointmentStatus,
  now: Date,
): { ok: true } | { ok: false; reason: TransitionReason; message: string } {
  const from = appointment.status;
  if (isCancelled(to)) {
    if (from === 'done' || isCancelled(from)) {
      return {
        ok: false,
        reason: 'invalid_transition',
        message: 'This appointment can no longer be cancelled.',
      };
    }
    return { ok: true };
  }
  if (VISIT_STATUSES.includes(to) && isFutureDay(appointment, now)) {
    return {
      ok: false,
      reason: 'future_day',
      message: 'Available on the day of the appointment.',
    };
  }
  if (to === 'no_show') {
    if (from !== 'booked') {
      return {
        ok: false,
        reason: 'invalid_transition',
        message: 'Only a booked appointment can be marked as no-show.',
      };
    }
    if (now.getTime() < Date.parse(appointment.start)) {
      return {
        ok: false,
        reason: 'too_early',
        message: 'You can mark a no-show once the start time has passed.',
      };
    }
    return { ok: true };
  }
  if (forward[from] === to) {
    if (to === 'in_consultation' && now.getTime() < Date.parse(appointment.start)) {
      return {
        ok: false,
        reason: 'too_early',
        message: 'Available once the appointment time is reached.',
      };
    }
    return { ok: true };
  }
  return {
    ok: false,
    reason: 'invalid_transition',
    message: `Can’t change status from ${from} to ${to}.`,
  };
}

export const canTransition = (
  appointment: Pick<Appointment, 'status' | 'start'>,
  to: AppointmentStatus,
  now: Date,
) => checkTransition(appointment, to, now).ok;

export const ALL_STATUSES: AppointmentStatus[] = [
  'booked',
  'arrived',
  'in_consultation',
  'done',
  'no_show',
  'cancelled_patient',
  'cancelled_practice',
];

/** Every status the appointment could move to now (for enabling/disabling actions). */
export const availableTransitions = (
  appointment: Pick<Appointment, 'status' | 'start'>,
  now: Date,
) => ALL_STATUSES.filter((s) => s !== appointment.status && canTransition(appointment, s, now));
