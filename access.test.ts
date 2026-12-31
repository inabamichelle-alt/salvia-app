/**
 * Conversation confidentiality in Salvia Pro (SDD §6.2, §10.4): each conversation has
 * one practice-side participant, and only that profile sees, counts, opens, answers,
 * marks read or hears about it.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

// In-memory localStorage for the persist middleware.
const memory = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (k: string) => memory.get(k) ?? null,
  setItem: (k: string, v: string) => void memory.set(k, v),
  removeItem: (k: string) => void memory.delete(k),
  clear: () => memory.clear(),
  key: () => null,
  length: 0,
});

const { useDb } = await import('../store');
const { HUGO_ID, LEA_ID, MAIN_PRACTICE_ID } = await import('../seed');
const { canAccessThread, threadForProfile, threadsForProfile, unreadCountForProfile } =
  await import('../access');
const { messageFactsForProfile } = await import('../notices');
const { FRONT_DESK_SENDER, practitionerSender } = await import('../senders');

const PROFILES = ['pr_laurent', 'pr_nguyen', 'pr_moreau', 'pr_haddad', 'front_desk'] as const;
const threads = () => useDb.getState().threads;
const mainThreads = () => threads().filter((t) => t.practiceId === MAIN_PRACTICE_ID);
const unreadFor = (profileId: string) =>
  unreadCountForProfile(threads(), profileId, MAIN_PRACTICE_ID);
/** A seeded conversation owned by `owner`. */
const threadOf = (owner: string) => mainThreads().find((t) => t.participantId === owner)!;

describe('conversation access', () => {
  beforeEach(() => useDb.getState().resetData());

  it('gives every conversation exactly one practice-side participant and signs every message', () => {
    for (const t of threads()) {
      expect(typeof t.participantId).toBe('string');
      for (const m of t.messages) expect(m.sender.name).toBeTruthy();
    }
  });

  it.each(PROFILES)('lists only the conversations %s takes part in', (profileId) => {
    const own = threadsForProfile(threads(), profileId, MAIN_PRACTICE_ID);
    // A realistic inbox: at least two conversations each.
    expect(own.length).toBeGreaterThanOrEqual(2);
    expect(own.every((t) => t.participantId === profileId)).toBe(true);
    expect(own.every((t) => t.practiceId === MAIN_PRACTICE_ID)).toBe(true);
  });

  it('splits the practice inbox between the five profiles with no overlap', () => {
    const lists = PROFILES.map((p) => threadsForProfile(threads(), p, MAIN_PRACTICE_ID));
    const ids = lists.flatMap((l) => l.map((t) => t.id));
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.sort()).toEqual(
      mainThreads()
        .map((t) => t.id)
        .sort(),
    );
  });

  it('denies direct access to another profile’s conversation', () => {
    const laurents = threadOf('pr_laurent');
    expect(threadForProfile(threads(), laurents.id, 'pr_laurent', MAIN_PRACTICE_ID)).toEqual({
      ok: true,
      thread: laurents,
    });
    for (const other of PROFILES.filter((p) => p !== 'pr_laurent')) {
      expect(threadForProfile(threads(), laurents.id, other, MAIN_PRACTICE_ID)).toEqual({
        ok: false,
        reason: 'forbidden',
      });
    }
    expect(threadForProfile(threads(), 'thr_nope', 'pr_laurent', MAIN_PRACTICE_ID)).toEqual({
      ok: false,
      reason: 'not_found',
    });
    // Another practice's conversation is never in this practice's inbox.
    expect(
      canAccessThread({ ...laurents, practiceId: 'elsewhere' }, 'pr_laurent', MAIN_PRACTICE_ID),
    ).toBe(false);
  });

  it('tells and counts a patient message to Dr. Haddad for Dr. Haddad only', () => {
    const before = Object.fromEntries(PROFILES.map((p) => [p, unreadFor(p)]));
    const sent = useDb.getState().sendMessage(
      {
        patientId: HUGO_ID,
        subject: 'Rash after the vaccine',
        body: 'Is this normal?',
        participantId: 'pr_haddad',
      },
      'patient',
    );
    if (!sent.ok) throw new Error('send failed');
    expect(sent.value.thread.participantId).toBe('pr_haddad');

    for (const p of PROFILES) {
      expect(unreadFor(p)).toBe(before[p]! + (p === 'pr_haddad' ? 1 : 0));
      // The toast, bell entry and announcement come from these facts: null means silence.
      const facts = messageFactsForProfile(
        useDb.getState(),
        sent.value.thread.id,
        p,
        MAIN_PRACTICE_ID,
      );
      if (p === 'pr_haddad') expect(facts?.thread.subject).toBe('Rash after the vaccine');
      else expect(facts).toBeNull();
    }

    // The patient's reply stays with Dr. Haddad.
    const reply = useDb
      .getState()
      .sendMessage({ threadId: sent.value.thread.id, body: 'It has gone now.' }, 'patient');
    expect(reply.ok && reply.value.thread.participantId).toBe('pr_haddad');
  });

  it('keeps Nadia out of a doctor–patient conversation: no reading, replying or marking read', () => {
    const doctors = threadOf('pr_laurent');
    const unread = mainThreads().find(
      (t) => t.participantId === 'pr_laurent' && t.messages.some((m) => !m.readByPractice),
    )!;
    expect(threadForProfile(threads(), doctors.id, 'front_desk', MAIN_PRACTICE_ID).ok).toBe(false);

    const snapshot = threads();
    const reply = useDb
      .getState()
      .sendMessage(
        { threadId: doctors.id, body: 'Front desk here.', sender: FRONT_DESK_SENDER },
        'practice',
      );
    expect(reply).toMatchObject({ ok: false, reason: 'forbidden' });
    useDb.getState().markThreadRead(unread.id, 'practice', 'front_desk');
    useDb.getState().markThreadRead(unread.id, 'practice');
    expect(threads()).toBe(snapshot);

    // Dr. Laurent can.
    useDb.getState().markThreadRead(unread.id, 'practice', 'pr_laurent');
    expect(
      threads()
        .find((t) => t.id === unread.id)!
        .messages.every((m) => m.readByPractice),
    ).toBe(true);
  });

  it('gives a new practice conversation to the profile that starts it', () => {
    const laurent = practitionerSender(
      useDb.getState().practitioners.find((p) => p.id === 'pr_laurent')!,
    );
    const r = useDb
      .getState()
      .sendMessage(
        { patientId: LEA_ID, subject: 'Your results', body: 'All normal.', sender: laurent },
        'practice',
      );
    if (!r.ok) throw new Error('send failed');
    expect(r.value.thread.participantId).toBe('pr_laurent');
    expect(canAccessThread(r.value.thread, 'front_desk')).toBe(false);
  });

  it('asks the patient who to write to before starting a conversation', () => {
    const r = useDb
      .getState()
      .sendMessage({ patientId: LEA_ID, subject: 'Hello', body: 'A question.' }, 'patient');
    expect(r.ok).toBe(false);
  });
});
