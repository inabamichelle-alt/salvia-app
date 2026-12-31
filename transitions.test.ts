import { describe, expect, it } from 'vitest';
import { ALL_STATUSES, availableTransitions, canTransition, checkTransition } from '../transitions';
import type { AppointmentStatus } from '../types';

const start = '2026-01-12T09:00:00.000Z';
const before = new Date('2026-01-12T08:30:00.000Z');
const after = new Date('2026-01-12T09:05:00.000Z');
const a = (status: AppointmentStatus) => ({ status, start });

describe('status transitions', () => {
  it('follows the forward path booked → arrived → in_consultation → done', () => {
    expect(canTransition(a('booked'), 'arrived', before)).toBe(true);
    expect(canTransition(a('arrived'), 'in_consultation', after)).toBe(true);
    expect(canTransition(a('in_consultation'), 'done', after)).toBe(true);
  });

  it('lets a patient arrive at any time on the day, but starts only at the appointment time', () => {
    const visit = new Date(2026, 0, 12, 13, 30).toISOString();
    const morning = new Date(2026, 0, 12, 8, 30); // 5 hours early
    const atStart = new Date(2026, 0, 12, 13, 30);
    expect(canTransition({ status: 'booked', start: visit }, 'arrived', morning)).toBe(true);
    expect(
      checkTransition({ status: 'arrived', start: visit }, 'in_consultation', morning),
    ).toEqual({
      ok: false,
      reason: 'too_early',
      message: 'Available once the appointment time is reached.',
    });
    expect(canTransition({ status: 'arrived', start: visit }, 'done', morning)).toBe(false);
    expect(canTransition({ status: 'booked', start: visit }, 'no_show', morning)).toBe(false);
    expect(canTransition({ status: 'arrived', start: visit }, 'in_consultation', atStart)).toBe(
      true,
    );
    expect(canTransition({ status: 'in_consultation', start: visit }, 'done', atStart)).toBe(true);
    // Late in the evening, long after the visit, arriving is still possible.
    const evening = new Date(2026, 0, 12, 21, 0);
    expect(canTransition({ status: 'booked', start: visit }, 'arrived', evening)).toBe(true);
  });

  it('refuses skipping or going backwards', () => {
    expect(canTransition(a('booked'), 'in_consultation', after)).toBe(false);
    expect(canTransition(a('booked'), 'done', after)).toBe(false);
    expect(canTransition(a('arrived'), 'booked', after)).toBe(false);
    expect(canTransition(a('done'), 'in_consultation', after)).toBe(false);
  });

  it('allows no-show only for booked appointments after the start time', () => {
    expect(checkTransition(a('booked'), 'no_show', before)).toMatchObject({
      ok: false,
      reason: 'too_early',
    });
    expect(canTransition(a('booked'), 'no_show', after)).toBe(true);
    expect(canTransition(a('arrived'), 'no_show', after)).toBe(false);
  });

  it('allows cancelling anything that is not done or already cancelled', () => {
    for (const from of ['booked', 'arrived', 'in_consultation', 'no_show'] as AppointmentStatus[]) {
      expect(canTransition(a(from), 'cancelled_patient', after)).toBe(true);
      expect(canTransition(a(from), 'cancelled_practice', after)).toBe(true);
    }
    expect(canTransition(a('done'), 'cancelled_practice', after)).toBe(false);
    expect(canTransition(a('cancelled_patient'), 'cancelled_practice', after)).toBe(false);
  });

  it('matches the full transition table', () => {
    const table = Object.fromEntries(
      ALL_STATUSES.map((s) => [s, availableTransitions(a(s), after)]),
    );
    expect(table).toEqual({
      booked: ['arrived', 'no_show', 'cancelled_patient', 'cancelled_practice'],
      arrived: ['in_consultation', 'cancelled_patient', 'cancelled_practice'],
      in_consultation: ['done', 'cancelled_patient', 'cancelled_practice'],
      done: [],
      no_show: ['cancelled_patient', 'cancelled_practice'],
      cancelled_patient: [],
      cancelled_practice: [],
    });
  });

  it('refuses every visit status on a future day, but still allows cancelling (SDD §10.5)', () => {
    const morning = new Date(2026, 0, 12, 8, 30);
    const tomorrow = {
      status: 'booked' as const,
      start: new Date(2026, 0, 13, 9, 0).toISOString(),
    };
    for (const to of ['arrived', 'in_consultation', 'done', 'no_show'] as const) {
      expect(checkTransition(tomorrow, to, morning)).toMatchObject({
        ok: false,
        reason: 'future_day',
        message: 'Available on the day of the appointment.',
      });
    }
    expect(availableTransitions(tomorrow, morning)).toEqual([
      'cancelled_patient',
      'cancelled_practice',
    ]);
    // Late in the evening it is still the day before.
    expect(checkTransition(tomorrow, 'arrived', new Date(2026, 0, 12, 23, 59)).ok).toBe(false);
    expect(checkTransition(tomorrow, 'arrived', new Date(2026, 0, 13, 0, 1)).ok).toBe(true);
  });
});
