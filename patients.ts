/**
 * The practice's patient database (SDD §6.2, §6.3, §10.4). Pure read helpers: use them
 * inside useMemo with the raw tables as dependencies (see the note in store.ts).
 *
 * The database belongs to the practice: every Salvia Pro profile sees every patient,
 * whatever the practitioner filter says (access.ts → patientsForProfile). Relatives added
 * in the patient app join it at once, linked to the account holder (`accountLink`).
 */
import { isCancelled } from './transitions';
import type { Appointment, DbData, ID, Patient, Relation } from './types';

/**
 * Patients of the practice: those with a file there (`practiceIds`) and anyone with a
 * visit with one of its practitioners. Never narrowed by practitioner or by visits.
 */
export function practicePatients(
  db: Pick<DbData, 'patients' | 'appointments' | 'practitioners'>,
  practiceId: ID,
): Patient[] {
  const team = new Set(
    db.practitioners.filter((p) => p.practiceId === practiceId).map((p) => p.id),
  );
  const visited = new Set(
    db.appointments
      .filter((a) => team.has(a.practitionerId) && !isCancelled(a.status))
      .map((a) => a.patientId),
  );
  return db.patients.filter((p) => p.practiceIds.includes(practiceId) || visited.has(p.id));
}

/** The account holder a relative is linked to, if any. */
export const accountHolderOf = (patients: Patient[], patient: Patient): Patient | undefined =>
  patient.accountLink ? patients.find((p) => p.id === patient.accountLink!.holderId) : undefined;

/** The relatives linked to an account holder, in the order they were added. */
export function relativesOf(
  patients: Patient[],
  holderId: ID,
): { patient: Patient; relation: Relation }[] {
  return patients
    .filter((p) => p.accountLink?.holderId === holderId)
    .map((p) => ({ patient: p, relation: p.accountLink!.relation }));
}

export type ContactSource = 'own' | 'holder';
export interface ContactValue {
  value: string;
  source: ContactSource;
}
export interface PatientContact {
  phone?: ContactValue;
  email?: ContactValue;
  address?: ContactValue;
  /** The account holder, when the patient is a linked relative. */
  holder?: Patient;
}

/**
 * Phone, email and address for a patient file: their own, or else the account holder's
 * (a relative managed from Léa's account is reached through Léa).
 */
export function contactFor(patients: Patient[], patient: Patient): PatientContact {
  const holder = accountHolderOf(patients, patient);
  const pick = (key: 'phone' | 'email' | 'address'): ContactValue | undefined => {
    const own = patient[key]?.trim();
    if (own) return { value: own, source: 'own' };
    const inherited = holder?.[key]?.trim();
    return inherited ? { value: inherited, source: 'holder' } : undefined;
  };
  return { phone: pick('phone'), email: pick('email'), address: pick('address'), holder };
}

/** True while a patient added from the patient app hasn't been opened by this profile. */
export const isNewFor = (patient: Pick<Patient, 'fromApp'>, profileId: ID) =>
  !!patient.fromApp && !patient.fromApp.seenBy.includes(profileId);

/** "My patients" (SDD §6.2): at least one completed consultation with this practitioner. */
export function patientIdsSeenBy(appointments: Appointment[], practitionerId: ID): Set<ID> {
  return new Set(
    appointments
      .filter((a) => a.practitionerId === practitionerId && a.status === 'done')
      .map((a) => a.patientId),
  );
}
