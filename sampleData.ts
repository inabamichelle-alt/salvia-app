/** Fictional styleguide-only sample data (the real seed arrives in Phase 1). */
import type { ComboboxOption, MotiveColor, StatusKey } from '@/shared/ui';

export const practitionerOptions: ComboboxOption[] = [
  { value: 'laurent', label: 'Dr. Camille Laurent', description: 'General practitioner' },
  { value: 'nguyen', label: 'Dr. Thomas Nguyen', description: 'Dermatologist' },
  { value: 'moreau', label: 'Inès Moreau', description: 'Physiotherapist' },
  { value: 'haddad', label: 'Dr. Sofia Haddad', description: 'Pediatrician' },
];

export interface SamplePatient {
  id: string;
  name: string;
  age: number;
  phone: string;
  lastVisit: string;
  lastVisitSort: number;
  status: StatusKey;
  color: MotiveColor;
}

const raw: Array<[string, number, string, string, StatusKey, MotiveColor]> = [
  ['Léa Martin', 34, '06 12 48 73 90', '2026-11-28', 'booked', 'sage'],
  ['Hugo Martin', 7, '06 12 48 73 90', '2026-10-14', 'done', 'sky'],
  ['Jean Martin', 68, '06 71 22 05 38', '2026-09-02', 'done', 'sand'],
  ['Amira Benali', 29, '06 45 19 82 07', '2026-12-01', 'arrived', 'rose'],
  ['Lucas Petit', 41, '06 08 63 27 51', '2026-11-03', 'no_show', 'apricot'],
  ['Chloé Dubois', 52, '06 33 90 14 66', '2026-12-05', 'in_consultation', 'lavender'],
  ['Mamadou Diallo', 38, '06 59 41 70 23', '2026-08-21', 'cancelled', 'sage'],
  ['Linh Tran', 45, '06 27 85 36 12', '2026-11-17', 'done', 'sky'],
  ['Karim Haddad', 61, '06 92 04 58 31', '2026-10-30', 'booked', 'sand'],
  ['Inès Rousseau', 3, '06 16 72 93 40', '2026-12-02', 'done', 'rose'],
  ['Thomas Leroy', 77, '06 84 30 61 95', '2026-07-11', 'done', 'apricot'],
  ['Yasmine Mercier', 19, '06 40 57 28 84', '2026-11-25', 'pending', 'lavender'],
];

export const samplePatients: SamplePatient[] = raw.map(
  ([name, age, phone, iso, status, color], i) => {
    const [y, m, d] = iso.split('-');
    return {
      id: `p${i + 1}`,
      name,
      age,
      phone,
      lastVisit: `${d}/${m}/${y}`,
      lastVisitSort: Date.parse(iso),
      status,
      color,
    };
  },
);
