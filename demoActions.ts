/**
 * Demo controls actions (SDD §10.5). Each returns a sentence for the panel's status line.
 * They act as the patient side, so an open Salvia Pro tab gets the usual notification.
 */
import { now } from '@/shared/data/clock';
import { HUGO_ID, JEAN_ID, LEA_ID, MAIN_PRACTICE_ID } from '@/shared/data/seed';
import { byId, patientName, practitionerName } from '@/shared/data/selectors';
import { FRONT_DESK_ID, participantSender } from '@/shared/data/senders';
import type { ParticipantId, Practitioner } from '@/shared/data/types';
import { nextAvailableSlot } from '@/shared/data/slots';
import { useDb } from '@/shared/data/store';
import { formatRelativeDay, formatTime } from '@/shared/lib/format';
import { hubCopy } from './copy';

const DEMO_PRACTITIONER = 'pr_laurent';
const DEMO_VISIT_TYPE = 'vt_laurent_consult';

const pickPatient = () => {
  const pool = useDb
    .getState()
    .patients.filter((p) => ![LEA_ID, HUGO_ID, JEAN_ID].includes(p.id) && p.email);
  return pool[Math.floor(Math.random() * pool.length)];
};

export function simulateOnlineBooking(): { ok: boolean; message: string } {
  const db = useDb.getState();
  const patient = pickPatient();
  const t = now();
  const start = nextAvailableSlot(db, {
    practitionerId: DEMO_PRACTITIONER,
    visitTypeId: DEMO_VISIT_TYPE,
    from: t,
    now: t,
  });
  if (!patient || !start) return { ok: false, message: hubCopy.demo.bookingNoSlot };
  const result = db.createAppointment(
    {
      practitionerId: DEMO_PRACTITIONER,
      patientId: patient.id,
      visitTypeId: DEMO_VISIT_TYPE,
      start,
      mode: 'in_person',
      source: 'online',
    },
    'patient',
  );
  if (!result.ok) return { ok: false, message: result.message };
  const who = practitionerName(byId(db.practitioners, DEMO_PRACTITIONER));
  return {
    ok: true,
    message: hubCopy.demo.bookingDone(
      patientName(patient),
      who,
      `${formatRelativeDay(start, t)} at ${formatTime(start)}`,
    ),
  };
}

/**
 * A patient writes to one person at the practice (`to`: a practitioner id or
 * "front_desk"). For a practitioner, the patient is one they have seen, when there is one.
 */
export function simulatePatientMessage(to: ParticipantId = FRONT_DESK_ID): {
  ok: boolean;
  message: string;
} {
  const db = useDb.getState();
  const seen = new Set(
    db.appointments.filter((a) => a.practitionerId === to).map((a) => a.patientId),
  );
  const theirs = db.patients.filter(
    (p) => seen.has(p.id) && ![LEA_ID, HUGO_ID, JEAN_ID].includes(p.id),
  );
  const patient = theirs.length ? theirs[Math.floor(Math.random() * theirs.length)] : pickPatient();
  if (!patient) return { ok: false, message: hubCopy.demo.messageFailed };
  const sample =
    hubCopy.demo.sampleMessages[Math.floor(Math.random() * hubCopy.demo.sampleMessages.length)]!;
  const result = db.sendMessage(
    { patientId: patient.id, participantId: to, subject: sample.subject, body: sample.body },
    'patient',
  );
  const recipient = participantSender(db.practitioners, to).name;
  return result.ok
    ? { ok: true, message: hubCopy.demo.messageDone(patientName(patient), recipient) }
    : { ok: false, message: result.message };
}

/** Everyone a simulated patient message can go to: the practice's practitioners, then Nadia. */
export function messageRecipients(
  practitioners: Practitioner[],
): { value: ParticipantId; label: string }[] {
  return [
    ...practitioners
      .filter((p) => p.practiceId === MAIN_PRACTICE_ID)
      .map((p) => ({ value: p.id, label: `${practitionerName(p)} · ${p.specialty}` })),
    { value: FRONT_DESK_ID, label: hubCopy.demo.frontDesk },
  ];
}
