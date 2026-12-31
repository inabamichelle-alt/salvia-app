/**
 * Invoicing rule (SDD §10.5): marking an appointment as Done creates a pending
 * invoice, shown in Billing and in the patient file.
 */
import { dayKey, formatDateShort } from '@/shared/lib/format';
import type { Appointment, DbData, Invoice, PaymentMethod } from './types';

type InvoiceSource = Pick<DbData, 'visitTypes' | 'patients'>;

/** One invoice per appointment, so the id can be derived from it. */
export const invoiceIdFor = (appointmentId: string) => `inv_${appointmentId}`;

/** Printed reference, e.g. "INV-APT-0012" (derived from the id, so it never changes). */
export const invoiceNumber = (invoice: Pick<Invoice, 'id'>) =>
  invoice.id.replace(/^inv_/, 'INV-').replace(/_/g, '-').toUpperCase();

/** Title of the "Invoice" document shared with the patient once it is paid (SDD §10.5). */
export const invoiceDocumentTitle = (act: string | undefined, visitStart: string) =>
  `Invoice — ${act ?? 'Consultation'}, ${formatDateShort(visitStart)}`;

/** History entry added to the visit when its invoice is paid. */
export const invoicePaidEvent = (method: PaymentMethod) => `Invoice paid (${method})`;

/** Carte Vitale when the patient has one, card otherwise. Front desk can change it in Billing. */
export function defaultPaymentMethod(
  db: Pick<DbData, 'patients'>,
  patientId: string,
): PaymentMethod {
  return db.patients.find((p) => p.id === patientId)?.carteVitale === false
    ? 'Card'
    : 'Carte Vitale';
}

export function pendingInvoiceFor(db: InvoiceSource, appointment: Appointment): Invoice {
  return {
    id: invoiceIdFor(appointment.id),
    appointmentId: appointment.id,
    amountEur: db.visitTypes.find((v) => v.id === appointment.visitTypeId)?.priceEur ?? 0,
    method: defaultPaymentMethod(db, appointment.patientId),
    status: 'pending',
  };
}

/**
 * Keeps today's invoices in step with today's statuses after the seed or a
 * "Jump to time of day": every Done visit at the Salvia Pro practice has an invoice, and
 * pending invoices of visits that are no longer Done are dropped.
 */
export function reconcileTodayInvoices(
  db: Pick<DbData, 'appointments' | 'invoices' | 'visitTypes' | 'patients' | 'practitioners'>,
  now: Date,
  practiceId: string,
): Invoice[] {
  const today = dayKey(now);
  const practiceIds = new Set(
    db.practitioners.filter((p) => p.practiceId === practiceId).map((p) => p.id),
  );
  const todays = db.appointments.filter(
    (a) => dayKey(a.start) === today && practiceIds.has(a.practitionerId),
  );
  const doneIds = new Set(todays.filter((a) => a.status === 'done').map((a) => a.id));
  const todayIds = new Set(todays.map((a) => a.id));
  const kept = db.invoices.filter(
    (inv) =>
      !todayIds.has(inv.appointmentId) ||
      doneIds.has(inv.appointmentId) ||
      inv.status !== 'pending',
  );
  const invoiced = new Set(kept.map((inv) => inv.appointmentId));
  const added = todays
    .filter((a) => doneIds.has(a.id) && !invoiced.has(a.id))
    .map((a) => pendingInvoiceFor(db, a));
  return added.length || kept.length !== db.invoices.length ? [...kept, ...added] : db.invoices;
}
