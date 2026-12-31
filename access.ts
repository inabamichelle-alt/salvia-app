/**
 * Who sees what in Salvia Pro.
 *
 * Patient records (SDD §6.2): the patient database belongs to the practice. Every
 * profile, practitioner or front desk, sees, searches, opens and books for every patient
 * of the practice, whatever the practitioner filter says.
 *
 * Conversation confidentiality (SDD §6.2, §10.4). Each conversation has exactly one
 * practice-side participant (a practitioner id or "front_desk"). In Salvia Pro, a
 * profile sees, counts, reads, answers and marks read only the conversations
 * it is the participant of. Nobody has an override: not the front desk, not the
 * practitioners.
 *
 * Everything in Salvia Pro that touches conversations goes through these functions,
 * and the store re-checks them in its actions. In a real product the server must
 * enforce the same rule: a browser can always be made to show what it was sent.
 */
import { practicePatients } from './patients';
import { isUnreadFor, lastMessage } from './selectors';
import type { DbData, ID, Patient, ParticipantId, Thread } from './types';

/**
 * The patients a profile sees: all of the practice's, for every profile. `profileId` is
 * taken on purpose and never narrows the list (no "patients I have treated" rule).
 */
export function patientsForProfile(
  db: Pick<DbData, 'patients' | 'appointments' | 'practitioners'>,
  _profileId: ParticipantId,
  practiceId: ID,
): Patient[] {
  return practicePatients(db, practiceId);
}

export type ThreadAccess =
  { ok: true; thread: Thread } | { ok: false; reason: 'not_found' | 'forbidden' };

/** True only for the conversation's own practice-side participant. */
export const canAccessThread = (
  thread: Pick<Thread, 'participantId' | 'practiceId'>,
  profileId: ParticipantId,
  practiceId?: ID,
) => thread.participantId === profileId && (!practiceId || thread.practiceId === practiceId);

/** The profile's own conversations at the practice, most recent activity first. */
export function threadsForProfile(
  threads: Thread[],
  profileId: ParticipantId,
  practiceId: ID,
): Thread[] {
  return threads
    .filter((t) => canAccessThread(t, profileId, practiceId))
    .sort((a, b) => (lastMessage(b)?.sentAt ?? '').localeCompare(lastMessage(a)?.sentAt ?? ''));
}

/** Unread conversations for this profile (sidebar badge, Today's task). */
export const unreadCountForProfile = (
  threads: Thread[],
  profileId: ParticipantId,
  practiceId: ID,
) =>
  threadsForProfile(threads, profileId, practiceId).filter((t) => isUnreadFor(t, 'practice'))
    .length;

/**
 * Open one conversation as a profile (`/pro/messages/:threadId`): "forbidden" for
 * anyone but its participant, so the screen never gets the content.
 */
export function threadForProfile(
  threads: Thread[],
  threadId: ID | undefined,
  profileId: ParticipantId,
  practiceId: ID,
): ThreadAccess {
  const thread = threadId ? threads.find((t) => t.id === threadId) : undefined;
  if (!thread) return { ok: false, reason: 'not_found' };
  if (!canAccessThread(thread, profileId, practiceId)) return { ok: false, reason: 'forbidden' };
  return { ok: true, thread };
}
