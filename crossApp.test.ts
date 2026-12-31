import { addDays, differenceInCalendarDays, endOfDay, parseISO, startOfDay } from 'date-fns';
import { describe, expect, it } from 'vitest';
import { splitAppointments } from '@/apps/patient/lib/appointments';
import { agendaAppointments, buildColumns, layoutColumn } from '@/apps/pro/lib/agenda';
import { fitsWeeklyHours, generateSeed, LEA_ID, MAIN_PRACTICE_ID } from '../seed';

// Every day of one week, morning and evening: the demo must make sense on any day.
const MONDAY = new Date(2026, 11, 7);
const MOMENTS = Array.from({ length: 7 }, (_, i) => addDays(MONDAY, i)).flatMap((day) => [
  new Date(day.getFullYear(), day.getMonth(), day.getDate(), 8, 0),
  new Date(day.getFullYear(), day.getMonth(), day.getDate(), 19, 0),
]);

describe.each(MOMENTS.map((m) => [m.toString(), m] as const))(
  'patient app and Salvia Pro on %s',
  (_label, now) => {
    const db = generateSeed(now);
    const practice = new Set(
      db.practitioners.filter((p) => p.practiceId === MAIN_PRACTICE_ID).map((p) => p.id),
    );
    const { upcoming } = splitAppointments(db, now);

    it('shows Dr. Laurent, in person, in 1–2 days as Léa’s next appointment', () => {
      const next = upcoming[0]!;
      expect(next.patientId).toBe(LEA_ID);
      expect(next.practitionerId).toBe('pr_laurent');
      expect(next.mode).toBe('in_person');
      const days = differenceInCalendarDays(parseISO(next.start), now);
      expect(days).toBeGreaterThanOrEqual(1);
      expect(days).toBeLessThanOrEqual(2);
      expect(fitsWeeklyHours(db, next)).toBe(true);
    });

    it('only involves Canal Saint-Martin in the next 7 days', () => {
      const weekEnd = endOfDay(addDays(now, 7)).toISOString();
      const soon = upcoming.filter((a) => a.start <= weekEnd);
      expect(soon.length).toBeGreaterThanOrEqual(2);
      for (const a of soon) expect(practice.has(a.practitionerId)).toBe(true);
    });

    it('keeps other practices at least 14 days ahead', () => {
      const others = upcoming.filter((a) => !practice.has(a.practitionerId));
      expect(others.length).toBeGreaterThan(0);
      for (const a of others)
        expect(differenceInCalendarDays(parseISO(a.start), now)).toBeGreaterThanOrEqual(14);
    });

    it('puts every Canal Saint-Martin visit of the patient app in the Pro agenda', () => {
      const all = [...db.practitioners.filter((p) => practice.has(p.id))];
      for (const a of upcoming.filter((x) => practice.has(x.practitionerId))) {
        const day = parseISO(a.start);
        // Week view with every agenda shown (the front desk's), and the practitioner's own day.
        for (const [view, selected] of [
          ['week', all],
          ['day', all.filter((p) => p.id === a.practitionerId)],
        ] as const) {
          const columns = buildColumns(view, day, [...selected]);
          const shown = agendaAppointments(db.appointments, {
            practitionerIds: new Set(selected.map((p) => p.id)),
            from: startOfDay(columns[0]!.day).toISOString(),
            to: endOfDay(columns[columns.length - 1]!.day).toISOString(),
            showCancelled: false,
            visitTypeIds: [],
          });
          const column = columns.find((c) => differenceInCalendarDays(c.day, day) === 0)!;
          const placed = layoutColumn(
            shown.map((x) => ({
              kind: 'appointment' as const,
              id: x.id,
              item: x,
              practitionerId: x.practitionerId,
              firstVisit: false,
            })),
            column.day,
          ).find((p) => p.entry.id === a.id);
          expect(placed?.entry.item.start).toBe(a.start);
          expect(placed?.entry.practitionerId).toBe(a.practitionerId);
        }
      }
    });
  },
);
