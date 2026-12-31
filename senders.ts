/**
 * Who writes messages (SDD §10.4, added): a practitioner, the front desk, or the patient.
 * Each message stores its sender and each conversation who started it, so both apps
 * can show "Nadia · Front desk" or "Dr. Thomas Nguyen · Dermatologist".
 */
import { practitionerName } from './selectors';
import type { Account, MessageSender, ParticipantId, Patient, Practitioner, Thread } from './types';

/** The front desk's participant id (Nadia is staff, not a practitioner record). */
export const FRONT_DESK_ID: ParticipantId = 'front_desk';

/** Canal Saint-Martin, where Nadia works (= seed's MAIN_PRACTICE_ID; kept here to avoid an import cycle). */
export const NADIA_PRACTICE_ID = 'prac_csm';

/** Nadia, the practice's front desk (SDD §2). */
export const FRONT_DESK_SENDER: MessageSender = {
  kind: 'front_desk',
  id: FRONT_DESK_ID,
  name: 'Nadia',
  role: 'Front desk',
};

export const practitionerSender = (p: Practitioner): MessageSender => ({
  kind: 'practitioner',
  id: p.id,
  name: practitionerName(p),
  role: p.specialty,
});

export const patientSender = (
  p: Pick<Patient, 'id' | 'firstName' | 'lastName'>,
): MessageSender => ({
  kind: 'patient',
  id: p.id,
  name: `${p.firstName} ${p.lastName}`,
  role: 'Patient',
});

export const isStaff = (sender: MessageSender | undefined) => !!sender && sender.kind !== 'patient';

/** The participant id a staff sender writes as: their practitioner id, or "front_desk". */
export const participantOf = (sender: MessageSender): ParticipantId | undefined =>
  sender.kind === 'front_desk'
    ? FRONT_DESK_ID
    : sender.kind === 'practitioner'
      ? sender.id
      : undefined;

/** "Nadia · Front desk", "Dr. Thomas Nguyen · Dermatologist". */
export const senderLabel = (sender: MessageSender) => `${sender.name} · ${sender.role}`;

/**
 * The person a participant id stands for, as a sender ("Dr. Thomas Nguyen ·
 * Dermatologist", "Nadia · Front desk"). Another practice's front desk is just
 * "Front desk"; unknown practitioners read as the front desk.
 */
export function participantSender(
  practitioners: Practitioner[],
  participantId: ParticipantId,
  practiceId: string = NADIA_PRACTICE_ID,
): MessageSender {
  const p = practitioners.find((x) => x.id === participantId);
  if (p) return practitionerSender(p);
  return practiceId === NADIA_PRACTICE_ID
    ? FRONT_DESK_SENDER
    : { kind: 'front_desk', id: FRONT_DESK_ID, name: 'Front desk', role: 'Front desk' };
}

/** The person at the practice this conversation is with: its participant. */
export const threadContact = (thread: Thread, practitioners: Practitioner[]): MessageSender =>
  participantSender(practitioners, thread.participantId, thread.practiceId);

/**
 * Who writes for a patient: the account holder for themselves and their relatives
 * (Léa writes about Hugo), otherwise the patient themself.
 */
export function patientAuthor(
  db: { account: Account; patients: Patient[] },
  patientId: string,
): MessageSender {
  const isRelative = db.account.relatives.some((r) => r.patientId === patientId);
  const id = isRelative ? db.account.holderPatientId : patientId;
  const p = db.patients.find((x) => x.id === id);
  return p ? patientSender(p) : { kind: 'patient', id, name: 'Patient', role: 'Patient' };
}
