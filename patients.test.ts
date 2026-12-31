/**
 * The practice's patient database (SDD §6.2, §6.3, §10.4): every Salvia Pro profile sees
 * every patient of the practice, and a relative added in the patient app joins it at once,
 * linked to the account holder.
 */
import { addDays } from 'date-fns';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// In-memory localStorage for the persist middleware, shared by both store instances below.
const memory = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (k: string) => memory.get(k) ?? null,
  setItem: (k: string, v: string) => void memory.set(k, v),
  removeItem: (k: string) => void memory.delete(k),
  clear: () => memory.clear(),
  key: () => null,
  length: 0,
});

const { useDb, STORAGE_KEY, DB_VERSION } = await import('../store');
const { onSyncEvent, CHANNEL_NAME } = await import('../events');
const { HUGO_ID, JEAN_ID, LEA_ID, MAIN_PRACTICE_ID } = await import('../seed');
const { patientsForProfile, threadsForProfile } = await import('../access');
const { accountHolderOf, contactFor, isNewFor, relativesOf } = await import('../patients');
const { accountAppointments } = await import('../selectors');
const { nextAvailableSlot } = await import('../slots');
const { now } = await import('../clock');

const PROFILES = ['pr_laurent', 'pr_nguyen', 'pr_moreau', 'pr_haddad', 'front_desk'] as const;

const addJoe = () =>
  useDb.getState().addRelative(
    {
      firstName: 'Joe',
      lastName: 'Martin',
      birthDate: '1990-03-14',
      sex: 'M',
      carteVitale: false,
    },
    'Spouse',
  );

const idsFor = (profileId: string) =>
  patientsForProfile(useDb.getState(), profileId, MAIN_PRACTICE_ID).map((p) => p.id);

describe('practice patient database', () => {
  beforeEach(() => useDb.getState().resetData());

  it.each(PROFILES)('gives %s every patient of the practice', (profileId) => {
    const s = useDb.getState();
    const all = patientsForProfile(s, 'front_desk', MAIN_PRACTICE_ID).map((p) => p.id);
    expect(idsFor(profileId).sort()).toEqual([...all].sort());
    // Including people this practitioner has never seen.
    expect(idsFor(profileId)).toEqual(expect.arrayContaining([LEA_ID, HUGO_ID, JEAN_ID]));
  });

  it.each(PROFILES)('lists a relative added in the patient app for %s at once', (profileId) => {
    const events: { type: string; from: string; patientId?: string }[] = [];
    const off = onSyncEvent((e) => events.push(e as never));
    const joe = addJoe();
    off();
    expect(idsFor(profileId)).toContain(joe.id);
    expect(events).toContainEqual(
      expect.objectContaining({ type: 'patient.created', from: 'patient', patientId: joe.id }),
    );
    // New for every profile until each one opens the file.
    expect(
      isNewFor(
        useDb.getState().patients.find((p) => p.id === joe.id)!,
        profileId,
      ),
    ).toBe(true);
  });

  it('keeps the "New" badge per profile until that profile opens the file', () => {
    const joe = addJoe();
    useDb.getState().markPatientSeen(joe.id, 'front_desk');
    const saved = useDb.getState().patients.find((p) => p.id === joe.id)!;
    expect(isNewFor(saved, 'front_desk')).toBe(false);
    expect(isNewFor(saved, 'pr_laurent')).toBe(true);
    // Seeded patients are never "New".
    expect(
      isNewFor(
        useDb.getState().patients.find((p) => p.id === HUGO_ID)!,
        'pr_laurent',
      ),
    ).toBe(false);
  });

  it('links the relative to the account holder with the relation', () => {
    const joe = addJoe();
    const s = useDb.getState();
    const saved = s.patients.find((p) => p.id === joe.id)!;
    expect(saved.accountLink).toEqual({ holderId: LEA_ID, relation: 'Spouse' });
    expect(accountHolderOf(s.patients, saved)?.id).toBe(LEA_ID);
    const relatives = relativesOf(s.patients, LEA_ID);
    expect(relatives.map((r) => [r.patient.id, r.relation])).toEqual([
      [HUGO_ID, 'Child'],
      [JEAN_ID, 'Parent'],
      [joe.id, 'Spouse'],
    ]);
    useDb.getState().updateRelation(joe.id, 'Other');
    expect(useDb.getState().patients.find((p) => p.id === joe.id)!.accountLink?.relation).toBe(
      'Other',
    );
    // Taken off the account: the practice file stays, unlinked.
    useDb.getState().removeRelative(joe.id);
    const after = useDb.getState().patients.find((p) => p.id === joe.id)!;
    expect(after.accountLink).toBeUndefined();
    expect(idsFor('pr_laurent')).toContain(joe.id);
  });

  it('inherits phone, email and address from the account holder unless the relative has their own', () => {
    const joe = addJoe();
    const s = useDb.getState();
    const lea = s.patients.find((p) => p.id === LEA_ID)!;
    const c = contactFor(
      s.patients,
      s.patients.find((p) => p.id === joe.id)!,
    );
    expect(c.phone).toEqual({ value: lea.phone, source: 'holder' });
    expect(c.email).toEqual({ value: lea.email, source: 'holder' });
    expect(c.address).toEqual({ value: lea.address, source: 'holder' });
    expect(lea.address).toBeTruthy();
    // Hugo inherits everything; Jean has his own details.
    const hugo = contactFor(
      s.patients,
      s.patients.find((p) => p.id === HUGO_ID)!,
    );
    expect(hugo.phone?.source).toBe('holder');
    const jean = s.patients.find((p) => p.id === JEAN_ID)!;
    const jc = contactFor(s.patients, jean);
    expect(jc.phone).toEqual({ value: jean.phone, source: 'own' });
    expect(jc.address).toEqual({ value: jean.address, source: 'own' });
    // His own number wins once he has one.
    useDb.getState().updatePatient(joe.id, { phone: '06 00 00 00 01' });
    const s2 = useDb.getState();
    expect(
      contactFor(
        s2.patients,
        s2.patients.find((p) => p.id === joe.id)!,
      ).phone,
    ).toEqual({
      value: '06 00 00 00 01',
      source: 'own',
    });
  });

  it('lets a practitioner book the relative with no earlier visit, and Léa sees it', () => {
    const joe = addJoe();
    const s = useDb.getState();
    expect(s.appointments.some((a) => a.patientId === joe.id)).toBe(false);
    const start = nextAvailableSlot(s, {
      practitionerId: 'pr_laurent',
      visitTypeId: 'vt_laurent_consult',
      from: addDays(now(), 1),
      now: now(),
    })!;
    const result = useDb.getState().createAppointment(
      {
        practitionerId: 'pr_laurent',
        patientId: joe.id,
        visitTypeId: 'vt_laurent_consult',
        start,
        mode: 'in_person',
        source: 'phone',
      },
      'practice',
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const upcoming = accountAppointments(useDb.getState(), 'upcoming', now());
    const mine = upcoming.find((a) => a.id === result.value.id);
    expect(mine?.patientId).toBe(joe.id);
    expect(mine?.seenByPatient).toBe(false);
  });

  it('keeps conversations private per profile, also about a relative', () => {
    const joe = addJoe();
    const sent = useDb.getState().sendMessage(
      {
        practiceId: MAIN_PRACTICE_ID,
        patientId: joe.id,
        subject: 'About Joe',
        body: 'Hello',
        participantId: 'pr_nguyen',
      },
      'patient',
    );
    expect(sent.ok).toBe(true);
    if (!sent.ok) return;
    // Signed by the account holder, and only Dr. Nguyen has it.
    expect(sent.value.message.sender.id).toBe(LEA_ID);
    for (const profileId of PROFILES) {
      const has = threadsForProfile(useDb.getState().threads, profileId, MAIN_PRACTICE_ID).some(
        (t) => t.id === sent.value.thread.id,
      );
      expect(has).toBe(profileId === 'pr_nguyen');
    }
  });
});

describe('sync between two tabs', () => {
  beforeEach(() => useDb.getState().resetData());

  it('shows a relative added in one store instance in the other', async () => {
    // A second tab: a fresh copy of the store module over the same localStorage.
    vi.resetModules();
    const other = await import('../store');
    const otherAccess = await import('../access');
    await other.useDb.persist.rehydrate();
    expect(other.useDb).not.toBe(useDb);

    const heard = new Promise<{ type: string; patientId?: string }>((resolve) => {
      const ch = new BroadcastChannel(CHANNEL_NAME);
      ch.onmessage = (e: MessageEvent) => {
        if (e.data?.type !== 'patient.created') return;
        ch.close();
        resolve(e.data);
      };
    });
    const joe = addJoe();
    expect(await heard).toMatchObject({ type: 'patient.created', patientId: joe.id });

    // What sync.ts does on the storage event / channel message: rehydrate from storage.
    await other.useDb.persist.rehydrate();
    for (const profileId of PROFILES) {
      const ids = otherAccess
        .patientsForProfile(other.useDb.getState(), profileId, MAIN_PRACTICE_ID)
        .map((p) => p.id);
      expect(ids).toContain(joe.id);
    }
  });
});

describe('migration to version 7', () => {
  beforeEach(() => useDb.getState().resetData());

  it('gives a relative saved without a practice file one, linked to the holder', async () => {
    expect(DB_VERSION).toBe(7);
    const saved = JSON.parse(memory.get(STORAGE_KEY)!);
    // Version 6: relatives had no practice and no link; "Partner" instead of "Spouse".
    saved.state.patients.push({
      id: 'pat_old_joe',
      firstName: 'Joe',
      lastName: 'Martin',
      birthDate: '1990-03-14',
      sex: 'M',
      carteVitale: false,
      tags: [],
      practiceIds: [],
    });
    saved.state.account.relatives.push({ patientId: 'pat_old_joe', relation: 'Partner' });
    for (const p of saved.state.patients) {
      delete p.accountLink;
      delete p.address;
    }
    saved.state.version = 6;
    saved.version = 6;
    memory.set(STORAGE_KEY, JSON.stringify(saved));
    await useDb.persist.rehydrate();

    const s = useDb.getState();
    expect(s.version).toBe(DB_VERSION);
    const joe = s.patients.find((p) => p.id === 'pat_old_joe')!;
    expect(joe.practiceIds).toContain(MAIN_PRACTICE_ID);
    expect(joe.accountLink).toEqual({ holderId: LEA_ID, relation: 'Spouse' });
    expect(s.account.relatives.find((r) => r.patientId === 'pat_old_joe')?.relation).toBe('Spouse');
    expect(isNewFor(joe, 'pr_laurent')).toBe(true);
    expect(s.patients.find((p) => p.id === HUGO_ID)!.accountLink).toEqual({
      holderId: LEA_ID,
      relation: 'Child',
    });
    for (const profileId of PROFILES) expect(idsFor(profileId)).toContain('pat_old_joe');
    // The rest of the demo's data is kept, not reseeded.
    expect(s.appointments).toHaveLength(saved.state.appointments.length);
  });
});
