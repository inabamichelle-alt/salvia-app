/**
 * Helpers the apps' copy.ts files use to describe sync events.
 * Wording stays in each app's copy.ts; this only gathers the facts.
 */
import { formatDateTimeLong, formatRelativeDay, formatTime } from '@/shared/lib/format';
import { canAccessThread } from './access';
import { now } from './clock';
import { accountPatientIds, byId, patientName, practitionerName } from './selectors';
import type { DbState } from './store';
import type { ID, ParticipantId } from './types';

export function appointmentFacts(db: DbState, appointmentId: ID) {
  const a = byId(db.appointments, appointmentId);
  if (!a) return null;
  return {
    appointment: a,
    patient: patientName(byId(db.patients, a.patientId)),
    practitioner: practitionerName(byId(db.practitioners, a.practitionerId)),
    when: `${formatRelativeDay(a.start, now())} at ${formatTime(a.start)}`,
    /** "Monday 14 December at 10:30" */
    whenLong: formatDateTimeLong(a.start),
    visitType: byId(db.visitTypes, a.visitTypeId)?.name,
    /** First name when the visit is for a relative, not the account holder. */
    relative:
      a.patientId !== db.account.holderPatientId
        ? byId(db.patients, a.patientId)?.firstName
        : undefined,
    forAccount: accountPatientIds(db.account).includes(a.patientId),
  };
}

export function messageFacts(db: DbState, threadId: ID) {
  const t = byId(db.threads, threadId);
  if (!t) return null;
  return {
    thread: t,
    patient: patientName(byId(db.patients, t.patientId)),
    practice: byId(db.practices, t.practiceId)?.name ?? 'Your practice',
    forAccount: accountPatientIds(db.account).includes(t.patientId),
  };
}

/**
 * The same facts, for a Salvia Pro profile: only when it is the conversation's
 * participant (SDD §6.2). Every other profile's tab hears nothing, not even the
 * patient's name or the subject, so no toast, bell entry or announcement.
 */
export function messageFactsForProfile(
  db: DbState,
  threadId: ID,
  profileId: ParticipantId,
  practiceId: ID,
) {
  const f = messageFacts(db, threadId);
  return f && canAccessThread(f.thread, profileId, practiceId) ? f : null;
}

export function documentFacts(db: DbState, documentId: ID) {
  const d = byId(db.documents, documentId);
  if (!d) return null;
  return {
    document: d,
    patient: patientName(byId(db.patients, d.patientId)),
    forAccount: accountPatientIds(db.account).includes(d.patientId),
  };
}
