/**
 * Pure read helpers over the store's tables. Use them inside useMemo with the
 * raw table(s) as dependencies (see the note in store.ts).
 */
import { isSameDay, parseISO } from 'date-fns';
import { isCancelled } from './transitions';
import type {
  Account,
  Appointment,
  DbData,
  HealthDocument,
  ID,
  Invoice,
  Patient,
  Practitioner,
  Side,
  Thread,
} from './types';

export const byId = <T extends { id: ID }>(items: T[], id: ID | undefined): T | undefined =>
  id ? items.find((i) => i.id === id) : undefined;

export const patientName = (p: Pick<Patient, 'firstName' | 'lastName'> | undefined) =>
  p ? `${p.firstName} ${p.lastName}` : 'Unknown patient';

export const practitionerName = (
  p: Pick<Practitioner, 'title' | 'firstName' | 'lastName'> | undefined,
) => (p ? [p.title, p.firstName, p.lastName].filter(Boolean).join(' ') : 'Unknown practitioner');

/** Appointments starting on the given local day, in time order (cancelled included). */
export function appointmentsOnDay(
  appointments: Appointment[],
  day: Date,
  practitionerId?: ID,
): Appointment[] {
  return appointments
    .filter(
      (a) =>
        isSameDay(parseISO(a.start), day) &&
        (!practitionerId || a.practitionerId === practitionerId),
    )
    .sort((a, b) => a.start.localeCompare(b.start));
}

export const activeAppointments = (appointments: Appointment[]) =>
  appointments.filter((a) => !isCancelled(a.status));

/** Everyone the account holder can book for: holder first, then relatives. */
export function accountPatientIds(account: Account): ID[] {
  return [account.holderPatientId, ...account.relatives.map((r) => r.patientId)];
}

/** Upcoming (or past) non-cancelled appointments for the patient account. */
export function accountAppointments(
  db: Pick<DbData, 'appointments' | 'account'>,
  when: 'upcoming' | 'past',
  now: Date,
) {
  const ids = new Set(accountPatientIds(db.account));
  const t = now.getTime();
  return db.appointments
    .filter((a) => ids.has(a.patientId))
    .filter((a) =>
      when === 'upcoming'
        ? Date.parse(a.end) > t && !isCancelled(a.status)
        : Date.parse(a.end) <= t,
    )
    .sort((a, b) =>
      when === 'upcoming' ? a.start.localeCompare(b.start) : b.start.localeCompare(a.start),
    );
}

export const isUnreadFor = (thread: Thread, side: Side) =>
  thread.messages.some((m) => (side === 'patient' ? !m.readByPatient : !m.readByPractice));

export const unreadThreadCount = (threads: Thread[], side: Side, patientIds?: ID[]) =>
  threads.filter((t) => (!patientIds || patientIds.includes(t.patientId)) && isUnreadFor(t, side))
    .length;

export const lastMessage = (thread: Thread) => thread.messages[thread.messages.length - 1];

export const documentsForPatients = (documents: HealthDocument[], patientIds: ID[]) =>
  documents
    .filter((d) => patientIds.includes(d.patientId))
    .sort((a, b) => b.date.localeCompare(a.date));

export const invoiceForAppointment = (invoices: Invoice[], appointmentId: ID) =>
  invoices.find((inv) => inv.appointmentId === appointmentId);

/** A patient's invoices, newest visit first (patient file, SDD §10.5). */
export function invoicesForPatient(db: Pick<DbData, 'invoices' | 'appointments'>, patientId: ID) {
  const visits = new Map(
    db.appointments.filter((a) => a.patientId === patientId).map((a) => [a.id, a]),
  );
  return db.invoices
    .filter((inv) => visits.has(inv.appointmentId))
    .sort((a, b) =>
      visits.get(b.appointmentId)!.start.localeCompare(visits.get(a.appointmentId)!.start),
    );
}
