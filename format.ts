import { differenceInCalendarDays, differenceInYears, format, isValid, parseISO } from 'date-fns';
import { enGB } from 'date-fns/locale';
import { now as demoNow } from '@/shared/data/clock';

/** Locale rules (SDD §1.4): en-GB, DD/MM/YYYY, 24-hour, week starts Monday, EUR. */
export const locale = enGB;
export const weekStartsOn = 1 as const;

type DateInput = Date | string;
const toDate = (d: DateInput) => (typeof d === 'string' ? parseISO(d) : d);

/** 09:30 */
export const formatTime = (d: DateInput) => format(toDate(d), 'HH:mm', { locale });
/** 09:30–09:50 */
export const formatTimeRange = (start: DateInput, end: DateInput) =>
  `${formatTime(start)}–${formatTime(end)}`;
/** 14/01/2026 */
export const formatDateShort = (d: DateInput) => format(toDate(d), 'dd/MM/yyyy', { locale });
/** Tue 14 */
export const formatDayShort = (d: DateInput) => format(toDate(d), 'EEE d', { locale });
/** Tuesday 14 January */
export const formatDayLong = (d: DateInput) => format(toDate(d), 'EEEE d MMMM', { locale });
/** Tuesday 14 January 2026 */
export const formatDateLong = (d: DateInput) => format(toDate(d), 'EEEE d MMMM yyyy', { locale });
/** January 2026 */
export const formatMonth = (d: DateInput) => format(toDate(d), 'MMMM yyyy', { locale });
/** Tuesday 14 January at 09:30 (patient-side wording, SDD §9.4) */
export const formatDateTimeLong = (d: DateInput) => `${formatDayLong(d)} at ${formatTime(d)}`;

/** "Today", "Tomorrow", "Yesterday", otherwise "Tuesday 14 January". */
export function formatRelativeDay(d: DateInput, now: Date = demoNow()): string {
  const diff = differenceInCalendarDays(toDate(d), now);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  return formatDayLong(d);
}

/** Screen-reader sentence for a time slot (SDD §5.12): "Tuesday 14 January, 9:30, available". */
export function formatSlotLabel(d: DateInput, state: 'available' | 'unavailable' | 'selected') {
  return `${format(toDate(d), 'EEEE d MMMM, HH:mm', { locale })}, ${state}`;
}

/** 20 min · 1 h · 1 h 15 min */
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

const eur = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'EUR' });
/** €30.00 */
export const formatPrice = (amount: number) => eur.format(amount);

const eurShort = new Intl.NumberFormat('en-GB', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 0,
});
/** €30 (whole euros, for fee lists) */
export const formatPriceShort = (amount: number) =>
  Number.isInteger(amount) ? eurShort.format(amount) : eur.format(amount);

/** "0612345678" → "06 12 34 56 78" */
export function formatPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length !== 10) return raw;
  return digits.replace(/(\d{2})(?=\d)/g, '$1 ');
}

/** Whole years between a "1992-04-18" birth date and now. */
export function ageFrom(birthDate: string, now: Date = demoNow()): number {
  const d = parseISO(birthDate);
  return isValid(d) ? differenceInYears(now, d) : 0;
}

/** "34 years" / "1 year" */
export const formatAge = (birthDate: string, now?: Date) => {
  const age = ageFrom(birthDate, now);
  return `${age} ${age === 1 ? 'year' : 'years'}`;
};

/** Local day key, "2026-12-09". */
export const dayKey = (d: DateInput) => format(toDate(d), 'yyyy-MM-dd');
