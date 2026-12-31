/**
 * Seed data (SDD §9), generated relative to the real current date so the demo
 * is always fresh, and deterministic (seeded random) so the same day always
 * produces the same practices, patients and appointments.
 *
 * Only today's statuses depend on the time of day (see dayStatuses.ts).
 */
import { addDays, addMinutes, startOfDay, subDays, subYears } from 'date-fns';
import { dayKey } from '@/shared/lib/format';
import { syncTodayStatuses } from './dayStatuses';
import { reconcileTodayInvoices } from './invoices';
import { FRONT_DESK_ID, FRONT_DESK_SENDER, patientSender, practitionerSender } from './senders';
import { isWithinOpeningHours, overlaps, rangesFor, timeOnDay } from './slots';
import { isCancelled } from './transitions';
import type {
  Account,
  Appointment,
  AppointmentSource,
  AppointmentStatus,
  BookingSettings,
  DbData,
  HealthDocument,
  ID,
  Invoice,
  Message,
  MessageSender,
  MotiveColor,
  Patient,
  PaymentMethod,
  Practice,
  Practitioner,
  Thread,
  TimeBlock,
  TimeRange,
  VisitMode,
  VisitType,
  Weekday,
  WeeklyHours,
} from './types';

export { fateOf, statusForTime } from './dayStatuses';

/** Bump when the data changes shape or content: saved data from another version is migrated or reseeded. */
export const DB_VERSION = 7;

/* ------------------------------------------------------------------ */
/* Random                                                              */
/* ------------------------------------------------------------------ */

const SEED = 0x5a1f1a;

/** mulberry32: tiny, fast, good enough for demo data. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class Rng {
  private next: () => number;
  constructor(seed: number) {
    this.next = mulberry32(seed);
  }
  float() {
    return this.next();
  }
  int(min: number, max: number) {
    return min + Math.floor(this.next() * (max - min + 1));
  }
  chance(p: number) {
    return this.next() < p;
  }
  pick<T>(items: readonly T[]): T {
    return items[Math.floor(this.next() * items.length)]!;
  }
  weighted<T>(items: readonly T[], weights: readonly number[]): T {
    const total = weights.reduce((a, b) => a + b, 0);
    let r = this.next() * total;
    for (let i = 0; i < items.length; i++) {
      r -= weights[i]!;
      if (r < 0) return items[i]!;
    }
    return items[items.length - 1]!;
  }
  shuffle<T>(items: readonly T[]): T[] {
    const out = [...items];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [out[i], out[j]] = [out[j]!, out[i]!];
    }
    return out;
  }
}

/* ------------------------------------------------------------------ */
/* Practices and practitioners                                         */
/* ------------------------------------------------------------------ */

export const MAIN_PRACTICE_ID = 'prac_csm';

const practices: Practice[] = [
  {
    id: MAIN_PRACTICE_ID,
    name: 'Centre de Santé Canal Saint-Martin',
    address: '12 Rue des Récollets',
    postcode: '75010',
    city: 'Paris',
    area: 'Paris 10e',
    phone: '01 42 05 38 17',
    paymentMethods: ['Carte Vitale', 'Card', 'Cash'],
    openingNote: 'Step-free access. Lift to the 2nd floor.',
  },
  {
    id: 'prac_oberkampf',
    name: 'Cabinet Médical Oberkampf',
    address: '48 Rue Oberkampf',
    postcode: '75011',
    city: 'Paris',
    area: 'Paris 11e',
    phone: '01 43 57 21 90',
    paymentMethods: ['Carte Vitale', 'Card'],
  },
  {
    id: 'prac_marais',
    name: 'Centre Dentaire du Marais',
    address: '7 Rue de Bretagne',
    postcode: '75003',
    city: 'Paris',
    area: 'Paris 3e',
    phone: '01 42 72 64 05',
    paymentMethods: ['Carte Vitale', 'Card', 'Transfer'],
  },
  {
    id: 'prac_montmartre',
    name: 'Maison de Santé Montmartre',
    address: '21 Rue Lepic',
    postcode: '75018',
    city: 'Paris',
    area: 'Paris 18e',
    phone: '01 46 06 83 12',
    paymentMethods: ['Carte Vitale', 'Card', 'Cash'],
    openingNote: 'Ground floor, step-free entrance on Rue Lepic.',
  },
  {
    id: 'prac_belleville',
    name: 'Centre Médical Belleville',
    address: '90 Rue de Belleville',
    postcode: '75020',
    city: 'Paris',
    area: 'Paris 20e',
    phone: '01 43 66 19 48',
    paymentMethods: ['Carte Vitale', 'Card'],
  },
  {
    id: 'prac_montreuil',
    name: 'Cabinet Paramédical de Montreuil',
    address: '15 Rue de Paris',
    postcode: '93100',
    city: 'Montreuil',
    area: 'Montreuil',
    phone: '01 48 57 30 26',
    paymentMethods: ['Card', 'Cash', 'Transfer'],
  },
];

type VtDef = {
  key: string;
  name: string;
  durationMin: number;
  priceEur: number;
  mode: VisitType['mode'];
  newPatientsAllowed?: boolean;
  existingPatientsOnly?: boolean;
  color: MotiveColor;
  /** Relative frequency in generated bookings. */
  weight: number;
};

type Hours = Partial<Record<Weekday, TimeRange[]>>;

type PractitionerDef = Omit<Practitioner, 'id'> & {
  key: string;
  visitTypes: VtDef[];
  hours: Hours;
};

const r = (start: string, end: string): TimeRange => ({ start, end });
const days = (list: Weekday[], ranges: TimeRange[]): Hours =>
  Object.fromEntries(list.map((d) => [d, ranges])) as Hours;

const GP_DAY = [r('08:30', '12:30'), r('14:00', '19:00')];

const practitionerDefs: PractitionerDef[] = [
  {
    key: 'laurent',
    practiceId: MAIN_PRACTICE_ID,
    title: 'Dr.',
    firstName: 'Camille',
    lastName: 'Laurent',
    specialty: 'General practitioner',
    languages: ['French', 'English', 'Spanish'],
    sector: 'Sector 1',
    acceptsNewPatients: true,
    teleconsultation: true,
    avatarColor: 'sage',
    bio: 'General practitioner with a focus on preventive care, chronic conditions and family medicine. Sees adults and children.',
    visitTypes: [
      {
        key: 'consult',
        name: 'General consultation',
        durationMin: 20,
        priceEur: 30,
        mode: 'both',
        newPatientsAllowed: true,
        color: 'sage',
        weight: 6,
      },
      {
        key: 'followup',
        name: 'Follow-up visit',
        durationMin: 20,
        priceEur: 30,
        mode: 'both',
        existingPatientsOnly: true,
        color: 'sky',
        weight: 4,
      },
      {
        key: 'vaccine',
        name: 'Vaccination',
        durationMin: 15,
        priceEur: 30,
        mode: 'in_person',
        newPatientsAllowed: true,
        color: 'apricot',
        weight: 2,
      },
      {
        key: 'long',
        name: 'Long consultation (chronic care)',
        durationMin: 40,
        priceEur: 60,
        mode: 'in_person',
        existingPatientsOnly: true,
        color: 'lavender',
        weight: 1,
      },
    ],
    hours: { ...days([1, 2, 3, 4, 5], GP_DAY), 6: [r('09:00', '12:30')] },
  },
  {
    key: 'nguyen',
    practiceId: MAIN_PRACTICE_ID,
    title: 'Dr.',
    firstName: 'Thomas',
    lastName: 'Nguyen',
    specialty: 'Dermatologist',
    languages: ['French', 'English', 'Vietnamese'],
    sector: 'Sector 2',
    acceptsNewPatients: false,
    teleconsultation: true,
    avatarColor: 'sky',
    bio: 'Dermatologist for skin, hair and nail conditions, mole checks and follow-up of chronic skin disease.',
    visitTypes: [
      {
        key: 'first',
        name: 'First consultation',
        durationMin: 30,
        priceEur: 60,
        mode: 'in_person',
        newPatientsAllowed: true,
        color: 'sky',
        weight: 2,
      },
      {
        key: 'followup',
        name: 'Follow-up visit',
        durationMin: 20,
        priceEur: 50,
        mode: 'both',
        existingPatientsOnly: true,
        color: 'sage',
        weight: 4,
      },
      {
        key: 'mole',
        name: 'Mole check',
        durationMin: 30,
        priceEur: 60,
        mode: 'in_person',
        color: 'sand',
        weight: 3,
      },
      {
        key: 'video',
        name: 'Video follow-up',
        durationMin: 20,
        priceEur: 50,
        mode: 'video',
        existingPatientsOnly: true,
        color: 'lavender',
        weight: 1,
      },
    ],
    hours: {
      ...days([1, 2, 4], [r('09:00', '13:00'), r('14:00', '18:00')]),
      5: [r('09:00', '13:00')],
    },
  },
  {
    key: 'moreau',
    practiceId: MAIN_PRACTICE_ID,
    title: '',
    firstName: 'Inès',
    lastName: 'Moreau',
    specialty: 'Physiotherapist',
    languages: ['French', 'English', 'Portuguese'],
    sector: 'Sector 1',
    acceptsNewPatients: true,
    teleconsultation: false,
    avatarColor: 'lavender',
    bio: 'Physiotherapist for back and joint pain, sports injuries and post-operative rehabilitation.',
    visitTypes: [
      {
        key: 'session',
        name: 'Physiotherapy session',
        durationMin: 30,
        priceEur: 35,
        mode: 'in_person',
        newPatientsAllowed: true,
        color: 'lavender',
        weight: 6,
      },
      {
        key: 'assessment',
        name: 'Initial assessment',
        durationMin: 45,
        priceEur: 45,
        mode: 'in_person',
        newPatientsAllowed: true,
        color: 'sand',
        weight: 2,
      },
      {
        key: 'sports',
        name: 'Sports rehabilitation',
        durationMin: 45,
        priceEur: 45,
        mode: 'in_person',
        color: 'apricot',
        weight: 2,
      },
    ],
    hours: days([1, 2, 3, 4, 5], [r('08:00', '12:00'), r('13:30', '19:30')]),
  },
  {
    key: 'haddad',
    practiceId: MAIN_PRACTICE_ID,
    title: 'Dr.',
    firstName: 'Sofia',
    lastName: 'Haddad',
    specialty: 'Pediatrician',
    languages: ['French', 'English', 'Arabic'],
    sector: 'Sector 1',
    acceptsNewPatients: true,
    teleconsultation: true,
    avatarColor: 'rose',
    bio: 'Pediatrician caring for babies, children and teenagers: check-ups, vaccinations, growth and development.',
    visitTypes: [
      {
        key: 'child',
        name: 'Child consultation',
        durationMin: 30,
        priceEur: 50,
        mode: 'in_person',
        newPatientsAllowed: true,
        color: 'rose',
        weight: 6,
      },
      {
        key: 'vaccine',
        name: 'Vaccination',
        durationMin: 20,
        priceEur: 50,
        mode: 'in_person',
        newPatientsAllowed: true,
        color: 'apricot',
        weight: 3,
      },
      {
        key: 'newborn',
        name: 'Newborn check-up',
        durationMin: 40,
        priceEur: 60,
        mode: 'in_person',
        newPatientsAllowed: true,
        color: 'sand',
        weight: 1,
      },
      {
        key: 'video',
        name: 'Video advice',
        durationMin: 20,
        priceEur: 50,
        mode: 'video',
        existingPatientsOnly: true,
        color: 'sky',
        weight: 2,
      },
    ],
    hours: {
      ...days([1, 2, 3, 5], [r('09:00', '12:30'), r('14:00', '18:30')]),
      6: [r('09:00', '12:00')],
    },
  },
  {
    key: 'mercier',
    practiceId: 'prac_oberkampf',
    title: 'Dr.',
    firstName: 'Julien',
    lastName: 'Mercier',
    specialty: 'General practitioner',
    languages: ['French', 'English', 'Portuguese'],
    sector: 'Sector 1',
    acceptsNewPatients: true,
    teleconsultation: true,
    avatarColor: 'sand',
    bio: 'Family doctor in the 11th arrondissement. Same-day appointments every morning.',
    visitTypes: [
      {
        key: 'consult',
        name: 'General consultation',
        durationMin: 20,
        priceEur: 30,
        mode: 'both',
        newPatientsAllowed: true,
        color: 'sage',
        weight: 5,
      },
      {
        key: 'followup',
        name: 'Follow-up visit',
        durationMin: 15,
        priceEur: 30,
        mode: 'both',
        existingPatientsOnly: true,
        color: 'sky',
        weight: 3,
      },
      {
        key: 'cert',
        name: 'Medical certificate',
        durationMin: 15,
        priceEur: 30,
        mode: 'in_person',
        newPatientsAllowed: true,
        color: 'apricot',
        weight: 1,
      },
    ],
    hours: days([1, 2, 3, 4, 5], [r('08:00', '12:00'), r('15:00', '19:00')]),
  },
  {
    key: 'fontaine',
    practiceId: 'prac_oberkampf',
    title: '',
    firstName: 'Claire',
    lastName: 'Fontaine',
    specialty: 'Psychologist',
    languages: ['French', 'English', 'Spanish'],
    sector: 'Not contracted',
    acceptsNewPatients: false,
    teleconsultation: true,
    avatarColor: 'lavender',
    bio: 'Clinical psychologist for adults: anxiety, stress, life transitions. Sessions in person or by video.',
    visitTypes: [
      {
        key: 'first',
        name: 'First session',
        durationMin: 60,
        priceEur: 70,
        mode: 'in_person',
        newPatientsAllowed: true,
        color: 'lavender',
        weight: 1,
      },
      {
        key: 'session',
        name: 'Session',
        durationMin: 50,
        priceEur: 60,
        mode: 'both',
        existingPatientsOnly: true,
        color: 'sage',
        weight: 5,
      },
      {
        key: 'video',
        name: 'Video session',
        durationMin: 50,
        priceEur: 60,
        mode: 'video',
        existingPatientsOnly: true,
        color: 'sky',
        weight: 2,
      },
    ],
    hours: {
      ...days([1, 3, 4], [r('10:00', '13:00'), r('14:00', '20:00')]),
      6: [r('09:00', '13:00')],
    },
  },
  {
    key: 'rousseau',
    practiceId: 'prac_marais',
    title: 'Dr.',
    firstName: 'Amélie',
    lastName: 'Rousseau',
    specialty: 'Dentist',
    languages: ['French', 'English', 'Spanish'],
    sector: 'Sector 1',
    acceptsNewPatients: true,
    teleconsultation: false,
    avatarColor: 'apricot',
    bio: 'General dentistry: check-ups, scaling, fillings and dental emergencies.',
    visitTypes: [
      {
        key: 'checkup',
        name: 'Dental check-up',
        durationMin: 30,
        priceEur: 30,
        mode: 'in_person',
        newPatientsAllowed: true,
        color: 'sage',
        weight: 4,
      },
      {
        key: 'scaling',
        name: 'Scaling and polishing',
        durationMin: 45,
        priceEur: 45,
        mode: 'in_person',
        color: 'sky',
        weight: 3,
      },
      {
        key: 'urgent',
        name: 'Dental emergency',
        durationMin: 30,
        priceEur: 40,
        mode: 'in_person',
        newPatientsAllowed: true,
        color: 'rose',
        weight: 1,
      },
      {
        key: 'filling',
        name: 'Filling',
        durationMin: 45,
        priceEur: 50,
        mode: 'in_person',
        existingPatientsOnly: true,
        color: 'sand',
        weight: 2,
      },
    ],
    hours: days([1, 2, 3, 4, 5], [r('09:00', '13:00'), r('14:00', '18:30')]),
  },
  {
    key: 'benchekroun',
    practiceId: 'prac_montmartre',
    title: 'Dr.',
    firstName: 'Leïla',
    lastName: 'Benchekroun',
    specialty: 'Gynecologist',
    languages: ['French', 'English', 'Arabic'],
    sector: 'Sector 2',
    acceptsNewPatients: true,
    teleconsultation: true,
    avatarColor: 'rose',
    bio: 'Gynecologist for routine check-ups, contraception, pregnancy follow-up and menopause.',
    visitTypes: [
      {
        key: 'consult',
        name: 'Gynecological consultation',
        durationMin: 30,
        priceEur: 70,
        mode: 'in_person',
        newPatientsAllowed: true,
        color: 'rose',
        weight: 4,
      },
      {
        key: 'pregnancy',
        name: 'Pregnancy follow-up',
        durationMin: 30,
        priceEur: 70,
        mode: 'in_person',
        existingPatientsOnly: true,
        color: 'apricot',
        weight: 3,
      },
      {
        key: 'contraception',
        name: 'Contraception advice',
        durationMin: 20,
        priceEur: 60,
        mode: 'both',
        newPatientsAllowed: true,
        color: 'lavender',
        weight: 2,
      },
    ],
    hours: days([1, 2, 4, 5], [r('09:00', '12:30'), r('14:00', '18:00')]),
  },
  {
    key: 'diop',
    practiceId: 'prac_montmartre',
    title: 'Dr.',
    firstName: 'Fatou',
    lastName: 'Diop',
    specialty: 'General practitioner',
    languages: ['French', 'English', 'Portuguese'],
    sector: 'Sector 1',
    acceptsNewPatients: true,
    teleconsultation: true,
    avatarColor: 'sky',
    bio: 'General practitioner with an interest in women’s health and travel medicine.',
    visitTypes: [
      {
        key: 'consult',
        name: 'General consultation',
        durationMin: 20,
        priceEur: 30,
        mode: 'both',
        newPatientsAllowed: true,
        color: 'sage',
        weight: 5,
      },
      {
        key: 'travel',
        name: 'Travel consultation',
        durationMin: 30,
        priceEur: 30,
        mode: 'in_person',
        newPatientsAllowed: true,
        color: 'sand',
        weight: 1,
      },
      {
        key: 'followup',
        name: 'Follow-up visit',
        durationMin: 20,
        priceEur: 30,
        mode: 'video',
        existingPatientsOnly: true,
        color: 'sky',
        weight: 2,
      },
    ],
    hours: {
      ...days([2, 3, 4, 5], [r('08:30', '12:30'), r('14:00', '18:30')]),
      6: [r('09:00', '12:00')],
    },
  },
  {
    key: 'dupont',
    practiceId: 'prac_belleville',
    title: 'Dr.',
    firstName: 'Marc',
    lastName: 'Dupont',
    specialty: 'Ophthalmologist',
    languages: ['French', 'English', 'Spanish'],
    sector: 'Sector 2',
    acceptsNewPatients: true,
    teleconsultation: false,
    avatarColor: 'sand',
    bio: 'Ophthalmologist for eye exams, glasses and contact lens prescriptions, and glaucoma follow-up.',
    visitTypes: [
      {
        key: 'exam',
        name: 'Eye exam',
        durationMin: 30,
        priceEur: 55,
        mode: 'in_person',
        newPatientsAllowed: true,
        color: 'sky',
        weight: 4,
      },
      {
        key: 'lenses',
        name: 'Contact lens fitting',
        durationMin: 45,
        priceEur: 80,
        mode: 'in_person',
        color: 'lavender',
        weight: 1,
      },
      {
        key: 'glaucoma',
        name: 'Glaucoma follow-up',
        durationMin: 30,
        priceEur: 60,
        mode: 'in_person',
        existingPatientsOnly: true,
        color: 'sage',
        weight: 2,
      },
    ],
    hours: days([1, 2, 3, 4], [r('09:00', '12:30'), r('14:00', '18:00')]),
  },
  {
    key: 'tan',
    practiceId: 'prac_belleville',
    title: 'Dr.',
    firstName: 'Pierre-Yves',
    lastName: 'Tan',
    specialty: 'Dentist',
    languages: ['French', 'English', 'Vietnamese'],
    sector: 'Sector 1',
    acceptsNewPatients: true,
    teleconsultation: false,
    avatarColor: 'sage',
    bio: 'Family dentist, gentle care for anxious patients and children.',
    visitTypes: [
      {
        key: 'checkup',
        name: 'Dental check-up',
        durationMin: 30,
        priceEur: 30,
        mode: 'in_person',
        newPatientsAllowed: true,
        color: 'sage',
        weight: 4,
      },
      {
        key: 'child',
        name: 'Child dental check-up',
        durationMin: 20,
        priceEur: 30,
        mode: 'in_person',
        newPatientsAllowed: true,
        color: 'apricot',
        weight: 2,
      },
      {
        key: 'scaling',
        name: 'Scaling and polishing',
        durationMin: 45,
        priceEur: 45,
        mode: 'in_person',
        color: 'sky',
        weight: 2,
      },
    ],
    hours: {
      ...days([1, 2, 3, 5], [r('08:30', '12:30'), r('13:30', '17:30')]),
      6: [r('09:00', '13:00')],
    },
  },
  {
    key: 'lefevre',
    practiceId: 'prac_montreuil',
    title: '',
    firstName: 'Antoine',
    lastName: 'Lefèvre',
    specialty: 'Osteopath',
    languages: ['French', 'English', 'Arabic'],
    sector: 'Not contracted',
    acceptsNewPatients: true,
    teleconsultation: false,
    avatarColor: 'apricot',
    bio: 'Osteopath for back and neck pain, posture and sports recovery. Babies and pregnant patients welcome.',
    visitTypes: [
      {
        key: 'session',
        name: 'Osteopathy session',
        durationMin: 45,
        priceEur: 65,
        mode: 'in_person',
        newPatientsAllowed: true,
        color: 'apricot',
        weight: 5,
      },
      {
        key: 'baby',
        name: 'Baby osteopathy',
        durationMin: 30,
        priceEur: 55,
        mode: 'in_person',
        newPatientsAllowed: true,
        color: 'rose',
        weight: 1,
      },
      {
        key: 'sports',
        name: 'Sports recovery',
        durationMin: 45,
        priceEur: 70,
        mode: 'in_person',
        color: 'sage',
        weight: 2,
      },
    ],
    hours: {
      ...days([1, 2, 3, 4, 5], [r('09:00', '13:00'), r('14:00', '19:00')]),
      6: [r('09:00', '13:00')],
    },
  },
];

export const prId = (key: string) => `pr_${key}`;
export const vtId = (prKey: string, key: string) => `vt_${prKey}_${key}`;

/* ------------------------------------------------------------------ */
/* Patients                                                            */
/* ------------------------------------------------------------------ */

export const LEA_ID = 'pat_lea';
export const HUGO_ID = 'pat_hugo';
export const JEAN_ID = 'pat_jean';
const MARTINS = [LEA_ID, HUGO_ID, JEAN_ID];

// [first, last, sex, age]
const patientDefs: Array<[string, string, Patient['sex'], number]> = [
  ['Amira', 'Benali', 'F', 29],
  ['Chloé', 'Dubois', 'F', 52],
  ['Linh', 'Tran', 'F', 45],
  ['Inès', 'Rousseau', 'F', 3],
  ['Yasmine', 'Mercier', 'F', 19],
  ['Sophie', 'Lambert', 'F', 38],
  ['Aïcha', 'Traoré', 'F', 41],
  ['Manon', 'Girard', 'F', 27],
  ['Zoé', 'Martinez', 'F', 33],
  ['Mei', 'Chen', 'F', 58],
  ['Fatima', 'El Idrissi', 'F', 63],
  ['Clara', 'Bonnet', 'F', 22],
  ['Nora', 'Saïdi', 'F', 36],
  ['Léonie', 'Faure', 'F', 5],
  ['Jade', 'Pham', 'F', 9],
  ['Élise', 'Garnier', 'F', 90],
  ['Rose', 'Lemoine', 'F', 2],
  ['Ana', 'Ferreira', 'F', 47],
  ['Lucas', 'Petit', 'M', 41],
  ['Mamadou', 'Diallo', 'M', 38],
  ['Karim', 'Bensaïd', 'M', 61],
  ['Thomas', 'Leroy', 'M', 77],
  ['Antoine', 'Dupuis', 'M', 30],
  ['Youssef', 'Amrani', 'M', 26],
  ['Paul', 'Chevalier', 'M', 55],
  ['Noah', 'Bernard', 'M', 4],
  ['Adam', 'Kaci', 'M', 11],
  ['Gabriel', 'Simon', 'M', 13],
  ['Raphaël', 'Lopez', 'M', 35],
  ['Mehdi', 'Bouzid', 'M', 44],
  ['Julien', 'Marchand', 'M', 50],
  ['Bernard', 'Masson', 'M', 81],
  ['Quentin', 'Robin', 'M', 31],
  ['Ethan', 'Durand', 'M', 1],
  ['Tiago', 'Silva', 'M', 39],
  ['Kofi', 'Mensah', 'M', 70],
  ['Sacha', 'Morel', 'X', 24],
];

const TAGS = [
  'Prefers SMS',
  'Chronic care',
  'Interpreter: Arabic',
  'Pregnancy follow-up',
  'Diabetes follow-up',
  'Prefers email',
];
const ALERTS = [
  'Allergy: penicillin',
  'Allergy: latex',
  'Asthma',
  'Allergy: ibuprofen',
  'Type 2 diabetes',
];

const asciiSlug = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z]+/g, '');

const phone = (rng: Rng) =>
  `06 ${Array.from({ length: 4 }, () => String(rng.int(0, 99)).padStart(2, '0')).join(' ')}`;

function birthDateFor(rng: Rng, today: Date, age: number) {
  return dayKey(subDays(subYears(today, age), rng.int(10, 350)));
}

/* ------------------------------------------------------------------ */
/* Generator                                                           */
/* ------------------------------------------------------------------ */

export function generateSeed(now: Date): DbData {
  const rng = new Rng(SEED);
  const today = startOfDay(now);
  const iso = (d: Date) => d.toISOString();

  /* Static tables */
  const practitioners: Practitioner[] = practitionerDefs.map(
    ({ key, visitTypes: _v, hours: _h, ...p }) => ({
      ...p,
      id: prId(key),
    }),
  );

  const visitTypes: VisitType[] = practitionerDefs.flatMap((p) =>
    p.visitTypes.map((v) => ({
      id: vtId(p.key, v.key),
      practitionerId: prId(p.key),
      name: v.name,
      durationMin: v.durationMin,
      priceEur: v.priceEur,
      mode: v.mode,
      newPatientsAllowed: v.newPatientsAllowed ?? false,
      existingPatientsOnly: v.existingPatientsOnly ?? false,
      color: v.color,
      active: true,
    })),
  );

  const weeklyHours: WeeklyHours[] = practitionerDefs.flatMap((p) =>
    ([1, 2, 3, 4, 5, 6, 7] as Weekday[]).map((weekday) => ({
      practitionerId: prId(p.key),
      weekday,
      ranges: p.hours[weekday] ?? [],
    })),
  );

  const bookingSettings: BookingSettings[] = practices.map((p) => ({
    practiceId: p.id,
    onlineBookingEnabled: true,
    bookingWindowDays: p.id === MAIN_PRACTICE_ID ? 28 : 60,
    minNoticeHours: p.id === MAIN_PRACTICE_ID ? 2 : 1,
    remindersSms: true,
    remindersEmail: p.id === MAIN_PRACTICE_ID,
  }));

  /* Patients */
  const patients: Patient[] = [
    {
      id: LEA_ID,
      firstName: 'Léa',
      lastName: 'Martin',
      birthDate: birthDateFor(rng, today, 34),
      sex: 'F',
      phone: '06 12 48 73 90',
      email: 'lea.martin@example.com',
      address: '18 rue Bichat, 75010 Paris',
      carteVitale: true,
      tags: ['Prefers SMS'],
      notes: 'Allergy: seasonal pollen',
      practiceIds: [MAIN_PRACTICE_ID],
    },
    {
      id: HUGO_ID,
      firstName: 'Hugo',
      lastName: 'Martin',
      birthDate: birthDateFor(rng, today, 7),
      sex: 'M',
      // No contact details of his own: Léa's show on his file (SDD §6.3).
      carteVitale: true,
      tags: [],
      notes: 'Allergy: peanuts',
      practiceIds: [MAIN_PRACTICE_ID],
      accountLink: { holderId: LEA_ID, relation: 'Child' },
    },
    {
      id: JEAN_ID,
      firstName: 'Jean',
      lastName: 'Martin',
      birthDate: birthDateFor(rng, today, 68),
      sex: 'M',
      phone: '06 71 22 05 38',
      email: 'jean.martin@example.com',
      address: '7 avenue Parmentier, 75011 Paris',
      carteVitale: true,
      tags: ['Chronic care'],
      notes: 'High blood pressure',
      practiceIds: [MAIN_PRACTICE_ID],
      accountLink: { holderId: LEA_ID, relation: 'Parent' },
    },
    ...patientDefs.map(([first, last, sex, age], i): Patient => {
      const adult = age >= 16;
      const p: Patient = {
        id: `pat_${String(i + 1).padStart(3, '0')}`,
        firstName: first,
        lastName: last,
        birthDate: birthDateFor(rng, today, age),
        sex,
        phone: phone(rng),
        carteVitale: adult ? rng.chance(0.92) : true,
        tags: rng.chance(0.35) ? [rng.pick(TAGS)] : [],
        practiceIds: [MAIN_PRACTICE_ID],
      };
      if (adult) p.email = `${asciiSlug(first)}.${asciiSlug(last)}@example.com`;
      if (rng.chance(0.25)) p.notes = rng.pick(ALERTS);
      return p;
    }),
  ];

  const account: Account = {
    id: 'acc_lea',
    holderPatientId: LEA_ID,
    relatives: [
      { patientId: HUGO_ID, relation: 'Child' },
      { patientId: JEAN_ID, relation: 'Parent' },
    ],
  };

  const ageOf = new Map(
    patientDefs.map(([, , , age], i) => [`pat_${String(i + 1).padStart(3, '0')}`, age]),
  );
  const pool = patients.filter((p) => !MARTINS.includes(p.id));
  const kids = pool.filter((p) => (ageOf.get(p.id) ?? 30) < 16);
  const adults = pool.filter((p) => (ageOf.get(p.id) ?? 30) >= 16);

  /* Booking helpers */
  const tableForSlots = { weeklyHours };
  const appointments: Appointment[] = [];
  const timeBlocks: TimeBlock[] = [];
  const busy = new Map<ID, Array<[number, number]>>();
  let aptSeq = 0;

  const isFree = (practitionerId: ID, s: number, e: number) =>
    !(busy.get(practitionerId) ?? []).some(([bs, be]) => overlaps(s, e, bs, be));
  const markBusy = (practitionerId: ID, s: number, e: number) => {
    const list = busy.get(practitionerId) ?? [];
    list.push([s, e]);
    busy.set(practitionerId, list);
  };

  const isOpen = (practitionerId: ID, day: Date) =>
    rangesFor(tableForSlots, practitionerId, day).length > 0;
  const nextOpenDay = (practitionerId: ID, from: Date) => {
    let d = from;
    for (let i = 0; i < 14 && !isOpen(practitionerId, d); i++) d = addDays(d, 1);
    return d;
  };
  const previousOpenDay = (practitionerId: ID, from: Date) => {
    let d = from;
    for (let i = 0; i < 14 && !isOpen(practitionerId, d); i++) d = subDays(d, 1);
    return d;
  };

  const sourceLabel: Record<AppointmentSource, string> = {
    online: 'Booked online',
    phone: 'Booked by phone',
    walk_in: 'Walk-in',
  };

  function addAppointment(input: {
    practitionerId: ID;
    patientId: ID;
    visitType: VisitType;
    start: Date;
    mode: VisitMode;
    status: AppointmentStatus;
    source: AppointmentSource;
    createdAt: Date;
    patientMessage?: string;
  }): Appointment {
    aptSeq += 1;
    const id = `apt_${String(aptSeq).padStart(4, '0')}`;
    const end = addMinutes(input.start, input.visitType.durationMin);
    const createdAt = new Date(Math.min(input.createdAt.getTime(), now.getTime() - 60_000));
    const history: Appointment['history'] = [
      {
        at: iso(createdAt),
        event: sourceLabel[input.source],
        by: input.source === 'online' ? 'patient' : 'practice',
      },
    ];
    const status = input.status;
    const isToday = dayKey(input.start) === dayKey(today);
    // Past visits keep a short history (creation + outcome only) so the seed stays light.
    if (status === 'no_show' && !isToday) {
      history.push({
        at: iso(addMinutes(input.start, 20)),
        event: 'Marked as no-show',
        by: 'practice',
      });
    }
    if (status === 'cancelled_patient' || status === 'cancelled_practice') {
      // Two days before the visit, but never later than the clock.
      const at = new Date(
        Math.max(
          createdAt.getTime(),
          Math.min(now.getTime() - 60_000, input.start.getTime() - 2 * 86_400_000),
        ),
      );
      history.push({
        at: iso(at),
        event: status === 'cancelled_patient' ? 'Cancelled by patient' : 'Cancelled by practice',
        by: status === 'cancelled_patient' ? 'patient' : 'practice',
      });
    }
    const appt: Appointment = {
      id,
      practitionerId: input.practitionerId,
      patientId: input.patientId,
      visitTypeId: input.visitType.id,
      start: iso(input.start),
      end: iso(end),
      mode: input.mode,
      status,
      source: input.source,
      createdAt: iso(createdAt),
      history,
    };
    if (input.patientMessage) appt.patientMessage = input.patientMessage;
    appointments.push(appt);
    if (!isCancelled(status)) markBusy(input.practitionerId, input.start.getTime(), end.getTime());
    return appt;
  }

  const vt = (prKey: string, key: string) => visitTypes.find((v) => v.id === vtId(prKey, key))!;
  const at = (day: Date, hhmm: string) => timeOnDay(day, hhmm);

  /* Time blocks (placed first so bookings avoid them) */
  const blockDefs: Array<[string, number, string, string, string]> = [
    ['laurent', 7, '17:00', '19:00', 'Team meeting'],
    ['haddad', 10, '09:00', '12:00', 'Training'],
    ['moreau', 3, '14:00', '15:30', 'Admin time'],
    ['nguyen', -9, '14:00', '18:00', 'Conference'],
  ];
  blockDefs.forEach(([key, offset, start, end, reason], i) => {
    const id = prId(key);
    const day =
      offset >= 0
        ? nextOpenDay(id, addDays(today, offset))
        : previousOpenDay(id, addDays(today, offset));
    const s = at(day, start);
    const e = at(day, end);
    timeBlocks.push({
      id: `blk_${String(i + 1).padStart(3, '0')}`,
      practitionerId: id,
      start: iso(s),
      end: iso(e),
      reason,
    });
    markBusy(id, s.getTime(), e.getTime());
  });

  /* Léa's account (SDD §9.3) */
  const laurent = prId('laurent');
  const haddad = prId('haddad');
  const nguyen = prId('nguyen');
  const rousseau = prId('rousseau');
  /** First day, in the order of preference given, on which the practitioner is open. */
  const firstOpen = (practitionerId: ID, offsets: number[]) => {
    const day = offsets.map((o) => addDays(today, o)).find((d) => isOpen(practitionerId, d));
    return day ?? nextOpenDay(practitionerId, addDays(today, offsets[0]!));
  };
  // The family's next visits are at the Salvia Pro practice, so both apps show them:
  // Léa with Dr. Laurent in 1–2 days (Saturday morning or a weekday, 09:30 is always open)…
  addAppointment({
    practitionerId: laurent,
    patientId: LEA_ID,
    visitType: vt('laurent', 'consult'),
    start: at(firstOpen(laurent, [2, 1]), '09:30'),
    mode: 'in_person',
    status: 'booked',
    source: 'online',
    createdAt: subDays(now, 3),
    patientMessage: 'I’d also like to renew my allergy prescription.',
  });
  addAppointment({
    practitionerId: haddad,
    patientId: HUGO_ID,
    visitType: vt('haddad', 'video'),
    // …and Hugo by video with Dr. Haddad later the same week (3–7 days ahead).
    start: at(firstOpen(haddad, [5, 4, 6, 3, 7]), '10:30'),
    mode: 'video',
    status: 'booked',
    source: 'online',
    createdAt: subDays(now, 2),
  });
  // Another practice, for realism: never within the next 7 days (at least 14 ahead),
  // so the near-term demo only involves Canal Saint-Martin.
  addAppointment({
    practitionerId: rousseau,
    patientId: LEA_ID,
    visitType: vt('rousseau', 'checkup'),
    start: at(nextOpenDay(rousseau, addDays(today, 20)), '10:00'),
    mode: 'in_person',
    status: 'booked',
    source: 'online',
    createdAt: subDays(now, 12),
  });
  const leaPast = [
    { pr: laurent, key: ['laurent', 'consult'], patient: LEA_ID, offset: 6 },
    { pr: haddad, key: ['haddad', 'child'], patient: HUGO_ID, offset: 12 },
    { pr: laurent, key: ['laurent', 'followup'], patient: JEAN_ID, offset: 19 },
    { pr: nguyen, key: ['nguyen', 'first'], patient: LEA_ID, offset: 26 },
  ].map((d) =>
    addAppointment({
      practitionerId: d.pr,
      patientId: d.patient,
      visitType: vt(d.key[0]!, d.key[1]!),
      start: at(previousOpenDay(d.pr, subDays(today, d.offset)), '11:00'),
      mode: 'in_person',
      status: 'done',
      source: 'online',
      createdAt: subDays(today, d.offset + 7),
    }),
  );

  /* Dr. Laurent today: always 14 appointments (SDD §9.3) */
  const todaySlots = [
    ...Array.from({ length: 8 }, (_, i) => addMinutes(at(today, '08:30'), i * 30)),
    ...Array.from({ length: 10 }, (_, i) => addMinutes(at(today, '14:00'), i * 30)),
  ];
  const todayVisitTypes = ['consult', 'consult', 'consult', 'followup', 'followup', 'vaccine'];
  rng
    .shuffle(todaySlots)
    .slice(0, 14)
    .sort((a, b) => a.getTime() - b.getTime())
    .forEach((start) => {
      const type = vt('laurent', rng.pick(todayVisitTypes));
      const mode: VisitMode = type.mode === 'both' && rng.chance(0.15) ? 'video' : 'in_person';
      const source = rng.weighted<AppointmentSource>(['online', 'phone', 'walk_in'], [55, 35, 10]);
      const createdAt = rng.chance(0.25) ? subDays(now, 0.5) : subDays(start, rng.int(1, 14));
      addAppointment({
        practitionerId: laurent,
        patientId: rng.pick(adults).id,
        visitType: type,
        start,
        mode,
        status: 'booked',
        source,
        createdAt,
      });
    });

  /* Everyone else: fill the calendar */
  const fill = (
    key: string,
    fromOffset: number,
    toOffset: number,
    occupancy: (offset: number) => number,
  ) => {
    const def = practitionerDefs.find((p) => p.key === key)!;
    const id = prId(key);
    const types = visitTypes.filter((v) => v.practitionerId === id);
    const weights = def.visitTypes.map((v) => v.weight);
    for (let offset = fromOffset; offset <= toOffset; offset++) {
      const day = addDays(today, offset);
      if (offset === 0 && key === 'laurent') continue;
      for (const range of rangesFor(tableForSlots, id, day)) {
        const rangeEnd = at(day, range.end).getTime();
        let t = at(day, range.start);
        for (;;) {
          const type = rng.weighted(types, weights);
          const take = rng.chance(occupancy(offset));
          const fate = rng.float();
          const end = addMinutes(t, type.durationMin).getTime();
          if (end > rangeEnd) break;
          if (take && isFree(id, t.getTime(), end)) {
            const past = offset < 0;
            const childFirst = key === 'haddad' || key === 'tan';
            const patient = childFirst
              ? rng.chance(0.85)
                ? rng.pick(kids)
                : rng.pick(adults)
              : rng.chance(0.08)
                ? rng.pick(kids)
                : rng.pick(adults);
            const mode: VisitMode =
              type.mode === 'video'
                ? 'video'
                : type.mode === 'both' && rng.chance(0.15)
                  ? 'video'
                  : 'in_person';
            let status: AppointmentStatus = 'booked';
            if (past)
              status =
                fate < 0.07
                  ? 'no_show'
                  : fate < 0.13
                    ? 'cancelled_patient'
                    : fate < 0.15
                      ? 'cancelled_practice'
                      : 'done';
            else if (fate < 0.05) status = 'cancelled_patient';
            const source = rng.weighted<AppointmentSource>(
              ['online', 'phone', 'walk_in'],
              past || offset === 0 ? [55, 35, 10] : [60, 40, 0],
            );
            const createdAt =
              !past && rng.chance(0.06)
                ? new Date(now.getTime() - rng.int(1, 22) * 3_600_000)
                : subDays(t, rng.int(1, 21));
            addAppointment({
              practitionerId: id,
              patientId: patient.id,
              visitType: type,
              start: t,
              mode,
              status,
              source,
              createdAt,
            });
          }
          t = new Date(end);
        }
      }
    }
  };

  // Dr. Laurent ≈ 65% over the next 21 days (busier this week, lighter later).
  fill('laurent', -30, -1, () => 0.72);
  fill('laurent', 1, 21, (o) => (o <= 7 ? 0.8 : o <= 14 ? 0.62 : 0.5));
  for (const key of ['nguyen', 'moreau', 'haddad']) {
    fill(key, -30, -1, () => 0.55);
    fill(key, 0, 21, (o) => (o <= 7 ? 0.6 : 0.4));
  }
  // Practices outside Salvia Pro only need realistic availability in the patient app.
  for (const key of [
    'mercier',
    'fontaine',
    'rousseau',
    'benchekroun',
    'diop',
    'dupont',
    'tan',
    'lefevre',
  ]) {
    fill(key, 0, 14, () => 0.3);
  }

  appointments.sort((a, b) => a.start.localeCompare(b.start));
  // Today's visits get the status that fits the clock (booked ones stay booked until then).
  appointments.splice(0, appointments.length, ...syncTodayStatuses(appointments, [], now));

  /* Invoices: every finished visit at the main practice (today's are pending, SDD §10.5) */
  const mainPractitionerIds = new Set(
    practitioners.filter((p) => p.practiceId === MAIN_PRACTICE_ID).map((p) => p.id),
  );
  const priceOf = new Map(visitTypes.map((v) => [v.id, v.priceEur]));
  let invSeq = 0;
  const invoices: Invoice[] = appointments
    .filter(
      (a) =>
        a.status === 'done' &&
        mainPractitionerIds.has(a.practitionerId) &&
        dayKey(a.start) < dayKey(today),
    )
    .map((a) => {
      invSeq += 1;
      const ageDays = (today.getTime() - Date.parse(a.start)) / 86_400_000;
      const method = rng.weighted<PaymentMethod>(
        ['Carte Vitale', 'Card', 'Cash', 'Transfer'],
        [50, 35, 10, 5],
      );
      const status: Invoice['status'] =
        ageDays > 14
          ? rng.chance(0.45)
            ? 'reimbursed'
            : 'paid'
          : rng.chance(0.3)
            ? 'pending'
            : 'paid';
      return {
        id: `inv_${String(invSeq).padStart(4, '0')}`,
        appointmentId: a.id,
        amountEur: priceOf.get(a.visitTypeId) ?? 30,
        method,
        status,
      };
    });

  /* Documents */
  const [leaRecent, hugoPast, jeanPast] = leaPast;
  const documents: HealthDocument[] = [
    {
      id: 'doc_001',
      patientId: LEA_ID,
      type: 'prescription',
      title: 'Prescription — allergy treatment',
      date: leaRecent!.end,
      sharedBy: 'practice',
      practitionerId: laurent,
      seenByPatient: false,
    },
    {
      id: 'doc_002',
      patientId: HUGO_ID,
      type: 'report',
      title: 'Consultation report — growth check',
      date: hugoPast!.end,
      sharedBy: 'practice',
      practitionerId: haddad,
      seenByPatient: true,
    },
    {
      id: 'doc_003',
      patientId: JEAN_ID,
      type: 'lab_result',
      title: 'Blood test results',
      date: jeanPast!.end,
      sharedBy: 'practice',
      practitionerId: laurent,
      seenByPatient: true,
    },
    {
      id: 'doc_004',
      patientId: HUGO_ID,
      type: 'other',
      title: 'Vaccination record',
      date: iso(subDays(at(today, '20:15'), 14)),
      sharedBy: 'patient',
      seenByPatient: true,
    },
  ];
  const docTitles: Array<[HealthDocument['type'], string]> = [
    ['prescription', 'Prescription'],
    ['report', 'Consultation report'],
    ['lab_result', 'Lab results'],
    ['prescription', 'Physiotherapy prescription'],
  ];
  appointments
    .filter(
      (a) =>
        a.status === 'done' &&
        mainPractitionerIds.has(a.practitionerId) &&
        !MARTINS.includes(a.patientId) &&
        dayKey(a.start) < dayKey(today),
    )
    .filter(() => rng.chance(0.12))
    .slice(0, 24)
    .forEach((a, i) => {
      const [type, title] = rng.pick(docTitles);
      documents.push({
        id: `doc_${String(i + 5).padStart(3, '0')}`,
        patientId: a.patientId,
        type,
        title,
        date: a.end,
        sharedBy: 'practice',
        practitionerId: a.practitionerId,
        seenByPatient: true,
      });
    });

  /*
   * Message threads: each one topic, between one patient and exactly one person at the
   * practice (`participantId`), every message signed. Each Salvia Pro profile has its own
   * (SDD §6.2: nobody sees anyone else's): Dr. Laurent 3, Dr. Nguyen 2, Inès Moreau 2,
   * Dr. Haddad 3, Nadia 4, each with at least one unread.
   */
  const hoursAgo = (h: number) => iso(new Date(now.getTime() - h * 3_600_000));
  const msg = (
    id: string,
    sender: MessageSender,
    body: string,
    sentAt: string,
    read: { patient: boolean; practice: boolean },
  ): Message => ({
    id,
    from: sender.kind === 'patient' ? 'patient' : 'practice',
    body,
    sentAt,
    readByPatient: read.patient,
    readByPractice: read.practice,
    sender,
  });
  const thread = (
    t: Omit<Thread, 'practiceId' | 'startedBy'> & { messages: [Message, ...Message[]] },
  ): Thread => ({ ...t, practiceId: MAIN_PRACTICE_ID, startedBy: t.messages[0].sender });
  const both = { patient: true, practice: true };
  const unreadByPractice = { patient: true, practice: false };
  const unreadByPatient = { patient: false, practice: true };
  const others = rng.shuffle(adults);
  const lea = patientSender(patients.find((p) => p.id === LEA_ID)!);
  const as = (p: Patient) => patientSender(p);
  const staff = (key: string) => practitionerSender(practitioners.find((p) => p.id === prId(key))!);
  const drLaurent = staff('laurent');
  const drNguyen = staff('nguyen');
  const ines = staff('moreau');
  const drHaddad = staff('haddad');
  const nadia = FRONT_DESK_SENDER;
  const [kidA, kidB] = kids;
  const threads: Thread[] = [
    /* Nadia, front desk: practical matters. */
    thread({
      id: 'thr_001',
      patientId: LEA_ID,
      participantId: FRONT_DESK_ID,
      subject: 'Prescription renewal',
      messages: [
        msg(
          'msg_001',
          lea,
          'Hello, could my allergy prescription be renewed before the spring? Thank you.',
          hoursAgo(30),
          both,
        ),
        msg(
          'msg_002',
          nadia,
          'Hello Ms Martin, I’ve added it to your next appointment with Dr. Laurent so she can renew it then. Kind regards, Nadia (front desk)',
          hoursAgo(26),
          unreadByPatient,
        ),
      ],
    }),
    thread({
      id: 'thr_005',
      patientId: others[2]!.id,
      participantId: FRONT_DESK_ID,
      subject: 'Running late',
      messages: [
        msg(
          'msg_007',
          as(others[2]!),
          'I’m on the metro, I’ll be about 10 minutes late. Sorry!',
          hoursAgo(1),
          unreadByPractice,
        ),
      ],
    }),
    thread({
      id: 'thr_006',
      patientId: others[3]!.id,
      participantId: FRONT_DESK_ID,
      subject: 'New phone number',
      messages: [
        msg(
          'msg_008',
          as(others[3]!),
          'Hello, please note my new phone number for reminders.',
          hoursAgo(72),
          both,
        ),
        msg('msg_009', nadia, 'Thank you, your file is up to date.', hoursAgo(70), both),
      ],
    }),
    thread({
      id: 'thr_007',
      patientId: others[4]!.id,
      participantId: FRONT_DESK_ID,
      subject: 'Invoice for my insurance',
      messages: [
        msg(
          'msg_010',
          as(others[4]!),
          'Could you send me the invoice for my last visit? My insurance needs it.',
          hoursAgo(120),
          both,
        ),
        msg(
          'msg_011',
          nadia,
          'Of course, you will find it in your documents.',
          hoursAgo(118),
          both,
        ),
      ],
    }),

    /* Dr. Camille Laurent, general practitioner. */
    thread({
      id: 'thr_008',
      patientId: LEA_ID,
      participantId: prId('laurent'),
      subject: 'Your blood test results',
      messages: [
        msg(
          'msg_012',
          drLaurent,
          'Hello Léa, your blood test results came back normal. We can go over them together at your next visit. Dr. Laurent',
          hoursAgo(24 * 4),
          both,
        ),
      ],
    }),
    thread({
      id: 'thr_003',
      patientId: others[0]!.id,
      participantId: prId('laurent'),
      subject: 'Question about my results',
      messages: [
        msg(
          'msg_005',
          as(others[0]!),
          'Hello Doctor, I received my blood test results. Is the cholesterol value something to worry about?',
          hoursAgo(20),
          unreadByPractice,
        ),
      ],
    }),
    thread({
      id: 'thr_004',
      patientId: others[1]!.id,
      participantId: prId('laurent'),
      subject: 'Sick note',
      messages: [
        msg(
          'msg_006',
          as(others[1]!),
          'Could I get a sick note for yesterday? I saw you last week for the same issue.',
          hoursAgo(2),
          unreadByPractice,
        ),
      ],
    }),

    /* Dr. Thomas Nguyen, dermatologist. */
    thread({
      id: 'thr_009',
      patientId: others[5]!.id,
      participantId: prId('nguyen'),
      subject: 'Mole check follow-up',
      messages: [
        msg(
          'msg_013',
          drNguyen,
          'Hello, the mole we looked at is benign. I’d like to see it again in six months; you can book online.',
          hoursAgo(24 * 3),
          both,
        ),
        msg(
          'msg_014',
          as(others[5]!),
          'Thank you, Doctor, that’s a relief.',
          hoursAgo(24 * 3 - 2),
          both,
        ),
      ],
    }),
    thread({
      id: 'thr_010',
      patientId: others[6]!.id,
      participantId: prId('nguyen'),
      subject: 'Cream not helping',
      messages: [
        msg(
          'msg_015',
          as(others[6]!),
          'Hello Doctor, after two weeks the cream hasn’t helped with the eczema. Should I keep using it?',
          hoursAgo(5),
          unreadByPractice,
        ),
      ],
    }),

    /* Inès Moreau, physiotherapist. */
    thread({
      id: 'thr_011',
      patientId: others[7]!.id,
      participantId: prId('moreau'),
      subject: 'Exercises after the session',
      messages: [
        msg(
          'msg_016',
          ines,
          'Hello, as promised: 3 sets of 10 heel raises and the hamstring stretch, morning and evening. Inès',
          hoursAgo(26),
          both,
        ),
        msg(
          'msg_017',
          as(others[7]!),
          'Thanks! Is it normal that the stretch hurts a little on the left side?',
          hoursAgo(3),
          unreadByPractice,
        ),
      ],
    }),
    thread({
      id: 'thr_012',
      patientId: others[8]!.id,
      participantId: prId('moreau'),
      subject: 'Knee still sore',
      messages: [
        msg(
          'msg_018',
          as(others[8]!),
          'My knee is still sore after running. Should I keep going to my sessions?',
          hoursAgo(24 * 6),
          both,
        ),
        msg(
          'msg_019',
          ines,
          'Yes, keep the sessions, and pause running until we see each other on Thursday.',
          hoursAgo(24 * 6 - 4),
          both,
        ),
      ],
    }),

    /* Dr. Sofia Haddad, pediatrician. */
    thread({
      id: 'thr_002',
      patientId: HUGO_ID,
      participantId: prId('haddad'),
      subject: 'Hugo’s vaccination booklet',
      messages: [
        msg(
          'msg_003',
          lea,
          'Should I bring Hugo’s vaccination booklet to the video appointment?',
          hoursAgo(24 * 9),
          both,
        ),
        msg(
          'msg_004',
          drHaddad,
          'No need for the video visit. Please upload a photo of the booster page in Documents and I will check it. Dr. Haddad',
          hoursAgo(24 * 9 - 3),
          both,
        ),
      ],
    }),
    thread({
      id: 'thr_013',
      patientId: kidA!.id,
      participantId: prId('haddad'),
      subject: 'Fever after the vaccine',
      messages: [
        msg(
          'msg_020',
          as(kidA!),
          'Hello Doctor, a slight fever since this morning, after yesterday’s vaccine. Is that expected?',
          hoursAgo(4),
          unreadByPractice,
        ),
      ],
    }),
    thread({
      id: 'thr_014',
      patientId: kidB!.id,
      participantId: prId('haddad'),
      subject: 'Growth check',
      messages: [
        msg(
          'msg_021',
          drHaddad,
          'Hello, the height and weight from the last visit are right on track. See you at the next check-up.',
          hoursAgo(24 * 5),
          both,
        ),
      ],
    }),
  ];

  return {
    version: DB_VERSION,
    seededOn: dayKey(today),
    practices,
    practitioners,
    visitTypes,
    weeklyHours,
    timeBlocks,
    bookingSettings,
    patients,
    account,
    appointments,
    threads,
    documents,
    invoices: reconcileTodayInvoices(
      { appointments, invoices, visitTypes, patients, practitioners },
      now,
      MAIN_PRACTICE_ID,
    ),
  };
}

/** True when the appointment fits its practitioner's weekly hours (today's 14 visits for Dr. Laurent may not on weekends). */
export const fitsWeeklyHours = (db: Pick<DbData, 'weeklyHours'>, a: Appointment) =>
  isWithinOpeningHours(db, a.practitionerId, a.start, a.end);
