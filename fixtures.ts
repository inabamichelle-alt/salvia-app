import type { Appointment, DbData, VisitType } from '../types';

/** Monday 12 January 2026 (local time) — a fixed week for slot tests. */
export const MONDAY = new Date(2026, 0, 12);
export const at = (day: Date, h: number, m = 0) => {
  const d = new Date(day);
  d.setHours(h, m, 0, 0);
  return d;
};

export const visitType: VisitType = {
  id: 'vt_1',
  practitionerId: 'pr_1',
  name: 'Consultation',
  durationMin: 30,
  priceEur: 30,
  mode: 'both',
  newPatientsAllowed: true,
  existingPatientsOnly: false,
  color: 'sage',
  active: true,
};

export function makeDb(overrides: Partial<DbData> = {}) {
  return {
    practitioners: [
      {
        id: 'pr_1',
        practiceId: 'prac_1',
        firstName: 'Ana',
        lastName: 'Test',
        title: 'Dr.' as const,
        specialty: 'General practitioner',
        languages: ['French'],
        sector: 'Sector 1' as const,
        acceptsNewPatients: true,
        teleconsultation: true,
        bio: '',
        avatarColor: 'sage' as const,
      },
    ],
    visitTypes: [visitType],
    weeklyHours: [
      {
        practitionerId: 'pr_1',
        weekday: 1 as const,
        ranges: [
          { start: '09:00', end: '12:00' },
          { start: '14:00', end: '16:00' },
        ],
      },
      { practitionerId: 'pr_1', weekday: 2 as const, ranges: [{ start: '09:00', end: '10:00' }] },
    ],
    timeBlocks: [],
    bookingSettings: [
      {
        practiceId: 'prac_1',
        onlineBookingEnabled: true,
        bookingWindowDays: 28,
        minNoticeHours: 2,
        remindersSms: true,
        remindersEmail: true,
      },
    ],
    appointments: [] as Appointment[],
    ...overrides,
  };
}

export function appt(start: Date, minutes: number, extra: Partial<Appointment> = {}): Appointment {
  return {
    id: extra.id ?? `apt_${start.getTime()}`,
    practitionerId: 'pr_1',
    patientId: 'pat_1',
    visitTypeId: 'vt_1',
    start: start.toISOString(),
    end: new Date(start.getTime() + minutes * 60_000).toISOString(),
    mode: 'in_person',
    status: 'booked',
    source: 'online',
    createdAt: start.toISOString(),
    history: [],
    ...extra,
  };
}
