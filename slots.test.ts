import { addDays } from 'date-fns';
import { describe, expect, it } from 'vitest';
import {
  findConflicts,
  generateSlots,
  hasConflict,
  isWithinOpeningHours,
  nextAvailableSlot,
  overlaps,
} from '../slots';
import { appt, at, makeDb, MONDAY } from './fixtures';

const hhmm = (d: Date) =>
  `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
/** "Now" well before Monday so min notice never matters unless a test wants it to. */
const EARLY = at(addDays(MONDAY, -3), 8);
const mondayQuery = (now = EARLY) => ({
  practitionerId: 'pr_1',
  visitTypeId: 'vt_1',
  from: MONDAY,
  to: addDays(MONDAY, 1),
  now,
});

describe('overlaps', () => {
  it('treats touching intervals as free', () => {
    expect(overlaps(0, 10, 10, 20)).toBe(false);
    expect(overlaps(10, 20, 0, 10)).toBe(false);
  });
  it('detects partial and full overlaps', () => {
    expect(overlaps(0, 10, 5, 15)).toBe(true);
    expect(overlaps(0, 30, 10, 20)).toBe(true);
    expect(overlaps(10, 20, 0, 30)).toBe(true);
  });
});

describe('generateSlots', () => {
  it('steps by the visit duration inside each opening range', () => {
    const slots = generateSlots(makeDb(), mondayQuery()).map(hhmm);
    expect(slots).toEqual([
      '09:00',
      '09:30',
      '10:00',
      '10:30',
      '11:00',
      '11:30',
      '14:00',
      '14:30',
      '15:00',
      '15:30',
    ]);
  });

  it('never returns a slot that runs past the end of a range', () => {
    const db = makeDb();
    db.visitTypes = [{ ...db.visitTypes[0]!, durationMin: 45 }];
    const slots = generateSlots(db, mondayQuery()).map(hhmm);
    // 09:00, 09:45, 10:30 (ends 11:15); 11:15 would end at 12:00 exactly → allowed
    expect(slots).toEqual(['09:00', '09:45', '10:30', '11:15', '14:00', '14:45']);
  });

  it('returns nothing on closed days', () => {
    const sunday = addDays(MONDAY, -1);
    expect(generateSlots(makeDb(), { ...mondayQuery(), from: sunday, to: MONDAY })).toEqual([]);
  });

  it('removes slots overlapping non-cancelled appointments', () => {
    const db = makeDb({ appointments: [appt(at(MONDAY, 9, 15), 30)] });
    const slots = generateSlots(db, mondayQuery()).map(hhmm);
    expect(slots).not.toContain('09:00');
    expect(slots).not.toContain('09:30');
    expect(slots).toContain('10:00');
  });

  it('keeps slots freed by cancelled appointments', () => {
    const db = makeDb({
      appointments: [
        appt(at(MONDAY, 9), 30, { status: 'cancelled_patient' }),
        appt(at(MONDAY, 10), 30, { status: 'cancelled_practice', id: 'b' }),
      ],
    });
    const slots = generateSlots(db, mondayQuery()).map(hhmm);
    expect(slots).toContain('09:00');
    expect(slots).toContain('10:00');
  });

  it('keeps slots blocked by done, arrived or no-show appointments', () => {
    const db = makeDb({
      appointments: [
        appt(at(MONDAY, 9), 30, { status: 'done', id: 'a' }),
        appt(at(MONDAY, 10), 30, { status: 'no_show', id: 'b' }),
        appt(at(MONDAY, 11), 30, { status: 'arrived', id: 'c' }),
      ],
    });
    const slots = generateSlots(db, mondayQuery()).map(hhmm);
    expect(slots).not.toContain('09:00');
    expect(slots).not.toContain('10:00');
    expect(slots).not.toContain('11:00');
  });

  it('allows a slot that starts exactly when an appointment ends', () => {
    const db = makeDb({ appointments: [appt(at(MONDAY, 9), 30)] });
    expect(generateSlots(db, mondayQuery()).map(hhmm)).toContain('09:30');
  });

  it('removes slots overlapping time blocks', () => {
    const db = makeDb({
      timeBlocks: [
        {
          id: 'blk',
          practitionerId: 'pr_1',
          start: at(MONDAY, 14).toISOString(),
          end: at(MONDAY, 15).toISOString(),
          reason: 'Meeting',
        },
      ],
    });
    const slots = generateSlots(db, mondayQuery()).map(hhmm);
    expect(slots).not.toContain('14:00');
    expect(slots).not.toContain('14:30');
    expect(slots).toContain('15:00');
  });

  it('ignores other practitioners’ appointments and blocks', () => {
    const db = makeDb({
      appointments: [appt(at(MONDAY, 9), 30, { practitionerId: 'pr_2' })],
      timeBlocks: [
        {
          id: 'b',
          practitionerId: 'pr_2',
          start: at(MONDAY, 14).toISOString(),
          end: at(MONDAY, 16).toISOString(),
          reason: '',
        },
      ],
    });
    const slots = generateSlots(db, mondayQuery()).map(hhmm);
    expect(slots).toContain('09:00');
    expect(slots).toContain('14:00');
  });

  it('applies the minimum notice', () => {
    // Now = Monday 09:10, notice 2 h → first slot at or after 11:10 → 11:30.
    const slots = generateSlots(makeDb(), mondayQuery(at(MONDAY, 9, 10))).map(hhmm);
    expect(slots[0]).toBe('11:30');
  });

  it('applies the booking window', () => {
    const db = makeDb();
    db.bookingSettings = [{ ...db.bookingSettings[0]!, bookingWindowDays: 1 }];
    const now = at(addDays(MONDAY, -1), 8); // Sunday: window covers Sunday + Monday
    const slots = generateSlots(db, { ...mondayQuery(now), to: addDays(MONDAY, 3) });
    expect(slots.length).toBeGreaterThan(0);
    expect(slots.every((s) => s < addDays(MONDAY, 1))).toBe(true);
  });

  it('returns nothing when online booking is off', () => {
    const db = makeDb();
    db.bookingSettings = [{ ...db.bookingSettings[0]!, onlineBookingEnabled: false }];
    expect(generateSlots(db, mondayQuery())).toEqual([]);
  });

  it('returns nothing for an inactive or foreign visit type', () => {
    const db = makeDb();
    db.visitTypes = [{ ...db.visitTypes[0]!, active: false }];
    expect(generateSlots(db, mondayQuery())).toEqual([]);
    expect(generateSlots(makeDb(), { ...mondayQuery(), visitTypeId: 'nope' })).toEqual([]);
  });

  it('finds the next available slot across days', () => {
    const db = makeDb({
      appointments: [appt(at(MONDAY, 9), 180), appt(at(MONDAY, 14), 120, { id: 'pm' })],
    });
    const next = nextAvailableSlot(db, {
      practitionerId: 'pr_1',
      visitTypeId: 'vt_1',
      from: MONDAY,
      now: EARLY,
    });
    expect(next).toEqual(at(addDays(MONDAY, 1), 9));
  });
});

describe('findConflicts', () => {
  const existing = appt(at(MONDAY, 10), 30, { id: 'existing' });

  it('reports overlapping appointments and blocks', () => {
    const db = makeDb({
      appointments: [existing],
      timeBlocks: [
        {
          id: 'blk',
          practitionerId: 'pr_1',
          start: at(MONDAY, 10, 15).toISOString(),
          end: at(MONDAY, 11).toISOString(),
          reason: '',
        },
      ],
    });
    const c = findConflicts(db, {
      practitionerId: 'pr_1',
      start: at(MONDAY, 10, 20),
      end: at(MONDAY, 10, 50),
    });
    expect(c.appointments.map((a) => a.id)).toEqual(['existing']);
    expect(c.blocks.map((b) => b.id)).toEqual(['blk']);
  });

  it('does not report touching edges', () => {
    const db = makeDb({ appointments: [existing] });
    expect(
      hasConflict(db, { practitionerId: 'pr_1', start: at(MONDAY, 10, 30), end: at(MONDAY, 11) }),
    ).toBe(false);
    expect(
      hasConflict(db, { practitionerId: 'pr_1', start: at(MONDAY, 9, 30), end: at(MONDAY, 10) }),
    ).toBe(false);
  });

  it('ignores cancelled appointments and the one being rescheduled', () => {
    const db = makeDb({
      appointments: [
        existing,
        appt(at(MONDAY, 10), 30, { id: 'gone', status: 'cancelled_patient' }),
      ],
    });
    const q = { practitionerId: 'pr_1', start: at(MONDAY, 10), end: at(MONDAY, 10, 30) };
    expect(hasConflict(db, q)).toBe(true);
    expect(hasConflict(db, { ...q, excludeAppointmentId: 'existing' })).toBe(false);
  });
});

describe('isWithinOpeningHours', () => {
  const db = makeDb();
  it('accepts times inside a range, edges included', () => {
    expect(isWithinOpeningHours(db, 'pr_1', at(MONDAY, 9), at(MONDAY, 12))).toBe(true);
  });
  it('rejects times across the lunch break or on closed days', () => {
    expect(isWithinOpeningHours(db, 'pr_1', at(MONDAY, 11, 45), at(MONDAY, 12, 15))).toBe(false);
    expect(
      isWithinOpeningHours(db, 'pr_1', at(addDays(MONDAY, 2), 9), at(addDays(MONDAY, 2), 9, 30)),
    ).toBe(false);
  });
});
