import { addDays, differenceInCalendarDays, getISODay, parseISO } from 'date-fns';
import { describe, expect, it } from 'vitest';
import { dayKey } from '@/shared/lib/format';
import { fitsWeeklyHours, generateSeed, HUGO_ID, JEAN_ID, LEA_ID, statusForTime } from '../seed';
import { isBlockingAppointment, overlaps } from '../slots';
import { appointmentsOnDay } from '../selectors';
import { CLOCK_PRESETS } from '../clock';

// A Wednesday at 11:20 and a Sunday evening: the seed must hold on any day.
const WEDNESDAY = new Date(2026, 11, 9, 11, 20);
const SUNDAY = new Date(2026, 11, 13, 19, 0);

describe.each([
  ['a weekday', WEDNESDAY],
  ['a Sunday', SUNDAY],
])('generateSeed on %s', (_label, now) => {
  const db = generateSeed(now);

  it('is deterministic', () => {
    expect(JSON.stringify(generateSeed(now))).toBe(JSON.stringify(db));
  });

  it('has the expected tables and volumes (SDD §9)', () => {
    expect(db.seededOn).toBe(dayKey(now));
    expect(db.practitioners).toHaveLength(12);
    expect(db.practitioners.filter((p) => p.practiceId === 'prac_csm')).toHaveLength(4);
    expect(db.patients).toHaveLength(40);
    for (const p of db.practitioners) {
      const types = db.visitTypes.filter((v) => v.practitionerId === p.id);
      expect(types.length).toBeGreaterThanOrEqual(3);
      expect(types.length).toBeLessThanOrEqual(6);
      const sunday = db.weeklyHours.find((w) => w.practitionerId === p.id && w.weekday === 7);
      expect(sunday?.ranges).toEqual([]);
    }
  });

  it('never double-books a practitioner or books over a time block', () => {
    const active = db.appointments.filter(isBlockingAppointment);
    const byPr = new Map<string, Array<[number, number]>>();
    for (const a of active) {
      const s = Date.parse(a.start);
      const e = Date.parse(a.end);
      const list = byPr.get(a.practitionerId) ?? [];
      expect(list.some(([bs, be]) => overlaps(s, e, bs, be))).toBe(false);
      list.push([s, e]);
      byPr.set(a.practitionerId, list);
      for (const b of db.timeBlocks.filter((t) => t.practitionerId === a.practitionerId)) {
        expect(overlaps(s, e, Date.parse(b.start), Date.parse(b.end))).toBe(false);
      }
    }
  });

  it('keeps every appointment inside opening hours, except Dr. Laurent’s fixed demo day', () => {
    const today = dayKey(now);
    const outside = db.appointments.filter(
      (a) =>
        !fitsWeeklyHours(db, a) &&
        !(a.practitionerId === 'pr_laurent' && dayKey(a.start) === today),
    );
    expect(outside).toEqual([]);
  });

  it('gives Dr. Laurent 14 appointments today', () => {
    expect(appointmentsOnDay(db.appointments, now, 'pr_laurent')).toHaveLength(14);
  });

  it('gives today’s appointments statuses that match the time of day', () => {
    for (const a of appointmentsOnDay(db.appointments, now)) {
      expect(a.status).toBe(statusForTime(a, now).status);
    }
  });

  it('only marks past appointments as done or no-show', () => {
    for (const a of db.appointments) {
      if (a.status === 'done' || a.status === 'no_show')
        expect(Date.parse(a.end)).toBeLessThanOrEqual(now.getTime());
      if (a.status === 'booked') expect(dayKey(a.start) >= dayKey(now)).toBe(true);
    }
  });

  it('seeds Léa’s account (SDD §9.3)', () => {
    expect(db.account.holderPatientId).toBe(LEA_ID);
    expect(db.account.relatives).toEqual([
      { patientId: HUGO_ID, relation: 'Child' },
      { patientId: JEAN_ID, relation: 'Parent' },
    ]);
    const family = [LEA_ID, HUGO_ID, JEAN_ID];
    const upcoming = db.appointments.filter(
      (a) => family.includes(a.patientId) && Date.parse(a.start) > now.getTime(),
    );
    const laurent = upcoming.find(
      (a) => a.patientId === LEA_ID && a.practitionerId === 'pr_laurent',
    );
    const haddad = upcoming.find(
      (a) => a.patientId === HUGO_ID && a.practitionerId === 'pr_haddad',
    );
    expect(laurent?.mode).toBe('in_person');
    const laurentIn = differenceInCalendarDays(parseISO(laurent!.start), now);
    expect(laurentIn).toBeGreaterThanOrEqual(1);
    expect(laurentIn).toBeLessThanOrEqual(2);
    expect(haddad?.mode).toBe('video');
    const haddadIn = differenceInCalendarDays(parseISO(haddad!.start), now);
    expect(haddadIn).toBeGreaterThan(laurentIn);
    expect(haddadIn).toBeLessThanOrEqual(7);
    const past = db.appointments.filter((a) => family.includes(a.patientId) && a.status === 'done');
    expect(past).toHaveLength(4);
    expect(
      db.documents.filter((d) => family.includes(d.patientId) && d.sharedBy === 'practice'),
    ).toHaveLength(3);
  });

  it('keeps Dr. Laurent busy over the next 21 days', () => {
    let open = 0;
    let booked = 0;
    for (let i = 1; i <= 21; i++) {
      const day = addDays(now, i);
      const ranges =
        db.weeklyHours.find(
          (w) => w.practitionerId === 'pr_laurent' && w.weekday === getISODay(day),
        )?.ranges ?? [];
      for (const r of ranges) {
        const [sh, sm] = r.start.split(':').map(Number);
        const [eh, em] = r.end.split(':').map(Number);
        open += eh! * 60 + em! - (sh! * 60 + sm!);
      }
      booked += appointmentsOnDay(db.appointments, day, 'pr_laurent')
        .filter(isBlockingAppointment)
        .reduce((sum, a) => sum + (Date.parse(a.end) - Date.parse(a.start)) / 60_000, 0);
    }
    const ratio = booked / open;
    expect(ratio).toBeGreaterThan(0.5);
    expect(ratio).toBeLessThan(0.8);
  });

  it('only invoices finished visits and references real appointments', () => {
    const ids = new Map(db.appointments.map((a) => [a.id, a]));
    for (const inv of db.invoices) expect(ids.get(inv.appointmentId)?.status).toBe('done');
    expect(db.invoices.length).toBeGreaterThan(50);
  });

  it('invoices every Done visit at the practice once, with today’s still pending', () => {
    const practice = new Set(
      db.practitioners.filter((p) => p.practiceId === 'prac_csm').map((p) => p.id),
    );
    const done = db.appointments.filter(
      (a) => a.status === 'done' && practice.has(a.practitionerId),
    );
    const perAppointment = new Map<string, number>();
    for (const inv of db.invoices) {
      perAppointment.set(inv.appointmentId, (perAppointment.get(inv.appointmentId) ?? 0) + 1);
    }
    for (const a of done) expect(perAppointment.get(a.id)).toBe(1);
    const today = dayKey(now);
    for (const inv of db.invoices) {
      const a = db.appointments.find((x) => x.id === inv.appointmentId)!;
      if (dayKey(a.start) === today) expect(inv.status).toBe('pending');
    }
  });

  it('has unread messages on both sides', () => {
    expect(db.threads.some((t) => t.messages.some((m) => !m.readByPractice))).toBe(true);
    expect(db.threads.some((t) => t.messages.some((m) => !m.readByPatient))).toBe(true);
  });

  it('stays small enough for localStorage', () => {
    expect(JSON.stringify(db).length).toBeLessThan(1_200_000);
  });
});

// SDD §10.5: nothing has happened to a visit that is later than the clock.
describe.each(
  [WEDNESDAY, SUNDAY].flatMap((day) =>
    Object.entries(CLOCK_PRESETS).map(([name, minutes]) => {
      const now = new Date(day);
      now.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
      return [`${name} on ${dayKey(now)}`, now] as const;
    }),
  ),
)('seed at %s', (_label, now) => {
  const db = generateSeed(now);
  const later = db.appointments.filter((a) => Date.parse(a.start) > now.getTime());
  const laterIds = new Set(later.map((a) => a.id));

  it.each(db.practitioners.map((p) => [p.id]))(
    'keeps %s’s future appointments booked or cancelled',
    (practitionerId) => {
      const mine = later.filter((a) => a.practitionerId === practitionerId);
      for (const a of mine) {
        expect(['booked', 'cancelled_patient', 'cancelled_practice']).toContain(a.status);
        expect(a.arrivedAt).toBeUndefined();
        expect(a.history.some((e) => /arrived|started|done|no-show/i.test(e.event))).toBe(false);
      }
    },
  );

  it('has no invoice or document for a visit that has not happened', () => {
    const byId = new Map(db.appointments.map((a) => [a.id, a]));
    for (const inv of db.invoices) {
      expect(laterIds.has(inv.appointmentId)).toBe(false);
      expect(byId.get(inv.appointmentId)?.status).toBe('done');
    }
    for (const d of db.documents) expect(Date.parse(d.date)).toBeLessThanOrEqual(now.getTime());
  });

  it('dates every history entry no later than the clock', () => {
    for (const a of db.appointments)
      for (const e of a.history) expect(Date.parse(e.at)).toBeLessThanOrEqual(now.getTime());
  });
});
