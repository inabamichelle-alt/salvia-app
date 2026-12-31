import { addDays } from 'date-fns';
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

const { useDb, STORAGE_KEY } = await import('../store');
const { onSyncEvent } = await import('../events');
const { nextAvailableSlot } = await import('../slots');
const { LEA_ID, MAIN_PRACTICE_ID } = await import('../seed');
const { invoicesForPatient } = await import('../selectors');
const { onlineBookingRequest } = await import('@/apps/patient/lib/appointments');
const { CLOCK_PRESETS, DEFAULT_DEMO_MINUTES, demoClockAt, getClock, now, setClock } =
  await import('../clock');

const laurentConsult = 'vt_laurent_consult';
const nextLaurentSlot = () => {
  const s = useDb.getState();
  return nextAvailableSlot(s, {
    practitionerId: 'pr_laurent',
    visitTypeId: laurentConsult,
    from: addDays(new Date(), 1),
    now: new Date(),
  })!;
};

/** A booked visit of Dr. Laurent's later today than the demo clock (08:30 after a reset). */
const laterTodayVisit = () =>
  useDb
    .getState()
    .appointments.find(
      (a) =>
        a.practitionerId === 'pr_laurent' &&
        a.status === 'booked' &&
        new Date(a.start).toDateString() === now().toDateString() &&
        Date.parse(a.start) > now().getTime(),
    )!;

/** Move the clock without re-deriving today's statuses (as if time had simply passed). */
const clockTo = (d: Date) => setClock(demoClockAt(d.getHours() * 60 + d.getMinutes()));

describe('store actions', () => {
  beforeEach(() => useDb.getState().resetData());

  it('creates an appointment, persists it and emits an event', () => {
    const events: string[] = [];
    const off = onSyncEvent((e) => events.push(e.type));
    const start = nextLaurentSlot();
    const result = useDb.getState().createAppointment(
      {
        practitionerId: 'pr_laurent',
        patientId: LEA_ID,
        visitTypeId: laurentConsult,
        start,
        mode: 'in_person',
        source: 'online',
      },
      'patient',
    );
    off();
    expect(result.ok).toBe(true);
    expect(events).toEqual(['appointment.created']);
    expect(memory.get(STORAGE_KEY)).toContain(result.ok ? result.value.id : 'missing');
  });

  it('opens a practice file for someone booked online, and records reminder consent', () => {
    // A relative added in the app already has a file at Léa's practice (SDD §6.3).
    const relative = useDb.getState().addRelative(
      {
        firstName: 'Ana',
        lastName: 'Martin',
        birthDate: '2019-03-02',
        sex: 'F',
        carteVitale: true,
      },
      'Child',
    );
    expect(relative.practiceIds).toEqual([MAIN_PRACTICE_ID]);
    // Someone the practice doesn't know yet gets a file when they book there.
    const newcomer = useDb.getState().createPatient({
      firstName: 'Alice',
      lastName: 'Durand',
      birthDate: '2019-03-02',
      sex: 'F',
      carteVitale: true,
      practiceIds: [],
    });
    const result = useDb.getState().createAppointment(
      {
        practitionerId: 'pr_laurent',
        patientId: newcomer.id,
        visitTypeId: laurentConsult,
        start: nextLaurentSlot(),
        mode: 'in_person',
        source: 'online',
        remindersAccepted: true,
      },
      'patient',
    );
    expect(result.ok).toBe(true);
    const saved = useDb.getState().patients.find((p) => p.id === newcomer.id);
    expect(saved?.practiceIds).toEqual([MAIN_PRACTICE_ID]);
    expect(result.ok && result.value.history.map((h) => h.event)).toEqual([
      'Booked online',
      'Reminders accepted',
    ]);
  });

  it.each([
    ['phone', 'practice', 'Booked by phone'],
    ['walk_in', 'practice', 'Walk-in'],
    // Salvia Pro records a visit the patient booked online elsewhere.
    ['online', 'practice', 'Booked online'],
    // The patient app always books online.
    ['online', 'patient', 'Booked online'],
  ] as const)('saves source %s booked by the %s side', (source, by, label) => {
    const result = useDb.getState().createAppointment(
      {
        practitionerId: 'pr_laurent',
        patientId: LEA_ID,
        visitTypeId: laurentConsult,
        start: nextLaurentSlot(),
        mode: 'in_person',
        source,
      },
      by,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const saved = useDb.getState().appointments.find((a) => a.id === result.value.id)!;
    expect(saved.source).toBe(source);
    expect(saved.history[0]).toMatchObject({ event: label, by });
    // Moving the visit keeps how it was booked.
    const moved = useDb
      .getState()
      .rescheduleAppointment(saved.id, addDays(new Date(saved.start), 7), 'practice', {
        allowOutsideHours: true,
        allowOverlap: true,
      });
    expect(moved.ok && moved.value.source).toBe(source);
  });

  it('saves every patient-app booking as an online booking, also for a relative', () => {
    for (const patientId of [LEA_ID, 'pat_hugo']) {
      const request = onlineBookingRequest('pr_laurent', {
        patientId,
        visitTypeId: laurentConsult,
        slot: nextLaurentSlot().toISOString(),
        mode: 'in_person',
        message: '  ',
        reminders: false,
      });
      expect(request.source).toBe('online');
      expect(request.patientMessage).toBeUndefined();
      const result = useDb.getState().createAppointment(request, 'patient');
      expect(result.ok && result.value.source).toBe('online');
      expect(result.ok && result.value.history[0]).toMatchObject({
        event: 'Booked online',
        by: 'patient',
      });
    }
  });

  it('refuses a double booking with a conflict', () => {
    const start = nextLaurentSlot();
    const input = {
      practitionerId: 'pr_laurent',
      patientId: LEA_ID,
      visitTypeId: laurentConsult,
      start,
      mode: 'in_person' as const,
      source: 'online' as const,
    };
    expect(useDb.getState().createAppointment(input, 'patient').ok).toBe(true);
    expect(useDb.getState().createAppointment(input, 'patient')).toMatchObject({
      ok: false,
      reason: 'conflict',
    });
  });

  it('lets the practice overbook on purpose with allowOverlap ("Book anyway")', () => {
    const start = nextLaurentSlot();
    const input = {
      practitionerId: 'pr_laurent',
      patientId: LEA_ID,
      visitTypeId: laurentConsult,
      start,
      mode: 'in_person' as const,
      source: 'phone' as const,
    };
    const first = useDb.getState().createAppointment(input, 'practice');
    expect(first.ok).toBe(true);
    const second = useDb.getState().createAppointment({ ...input, allowOverlap: true }, 'practice');
    expect(second.ok).toBe(true);
    // Moving onto an occupied time is refused, unless overlap is allowed.
    const freeLater = nextAvailableSlot(useDb.getState(), {
      practitionerId: 'pr_laurent',
      visitTypeId: laurentConsult,
      from: new Date(start.getTime() + 60_000),
      now: new Date(),
    })!;
    const later = useDb.getState().createAppointment({ ...input, start: freeLater }, 'practice');
    expect(later.ok).toBe(true);
    if (!later.ok || !first.ok) return;
    const move = (allowOverlap: boolean) =>
      useDb.getState().rescheduleAppointment(later.value.id, start, 'practice', { allowOverlap });
    expect(move(false)).toMatchObject({ ok: false, reason: 'conflict' });
    expect(move(true).ok).toBe(true);
  });

  it('records status changes in history and refuses invalid ones', () => {
    const start = nextLaurentSlot();
    const created = useDb.getState().createAppointment(
      {
        practitionerId: 'pr_laurent',
        patientId: LEA_ID,
        visitTypeId: laurentConsult,
        start,
        mode: 'in_person',
        source: 'phone',
      },
      'practice',
    );
    if (!created.ok) throw new Error('setup failed');
    // A future day: no status change, only cancel or move.
    for (const to of ['arrived', 'in_consultation', 'done', 'no_show'] as const) {
      expect(useDb.getState().changeStatus(created.value.id, to)).toMatchObject({
        ok: false,
        reason: 'future_day',
      });
    }
    // Later today.
    const id = laterTodayVisit().id;
    expect(useDb.getState().changeStatus(id, 'done')).toMatchObject({
      ok: false,
      reason: 'invalid_transition',
    });
    expect(useDb.getState().changeStatus(id, 'no_show')).toMatchObject({
      ok: false,
      reason: 'too_early',
    });
    const arrived = useDb.getState().changeStatus(id, 'arrived');
    expect(arrived.ok && arrived.value.arrivedAt).toBeTruthy();
    const cancelled = useDb.getState().cancelAppointment(id, 'patient', 'Feeling better');
    expect(cancelled.ok && cancelled.value.status).toBe('cancelled_patient');
    const history = useDb
      .getState()
      .appointments.find((a) => a.id === id)!
      .history.map((h) => h.event);
    expect(history.slice(-2)).toEqual([
      'Marked as arrived',
      'Cancelled by patient: Feeling better',
    ]);
    expect(
      useDb.getState().cancelAppointment(created.value.id, 'practice', 'Practitioner away').ok,
    ).toBe(true);
  });

  it('frees the slot after a cancellation and reschedules without self-conflict', () => {
    const start = nextLaurentSlot();
    const r = useDb.getState().createAppointment(
      {
        practitionerId: 'pr_laurent',
        patientId: LEA_ID,
        visitTypeId: laurentConsult,
        start,
        mode: 'in_person',
        source: 'online',
      },
      'patient',
    );
    if (!r.ok) throw new Error('setup failed');
    // Moving by 0 minutes overlaps only itself, which must not count.
    expect(useDb.getState().rescheduleAppointment(r.value.id, start, 'patient').ok).toBe(true);
    useDb.getState().cancelAppointment(r.value.id, 'patient');
    expect(nextLaurentSlot().getTime()).toBe(start.getTime());
  });

  it('messages the patient when the practice moves or cancels a visit, not when they do (SDD §6.3)', () => {
    const start = nextLaurentSlot();
    const r = useDb.getState().createAppointment(
      {
        practitionerId: 'pr_laurent',
        patientId: LEA_ID,
        visitTypeId: laurentConsult,
        start,
        mode: 'in_person',
        source: 'online',
      },
      'patient',
    );
    if (!r.ok) throw new Error('setup failed');
    const threadsBefore = useDb.getState().threads;
    const practiceMessages = () =>
      useDb
        .getState()
        .threads.filter((t) => t.appointmentId === r.value.id)
        .flatMap((t) => t.messages);
    const before = practiceMessages().length;
    const nguyen = {
      kind: 'practitioner' as const,
      id: 'pr_nguyen',
      name: 'Dr. Thomas Nguyen',
      role: 'Dermatologist',
    };

    useDb.getState().rescheduleAppointment(r.value.id, start, 'patient');
    expect(practiceMessages()).toHaveLength(before);

    const later = new Date(start.getTime() + 60 * 60_000);
    const events: string[] = [];
    const off = onSyncEvent((e) => events.push(e.type));
    useDb.getState().rescheduleAppointment(r.value.id, later, 'practice', {
      allowOverlap: true,
      allowOutsideHours: true,
    });
    useDb
      .getState()
      .cancelAppointment(r.value.id, 'practice', 'Practitioner unavailable', { sender: nguyen });
    off();
    const added = practiceMessages().slice(-2);
    expect(added).toHaveLength(2);
    // Each notice is signed by who made the change and lands in that profile's own
    // conversation about this visit (SDD §6.2): the front desk's move and Dr. Nguyen's
    // cancellation never share a thread. The patient's other conversations are untouched.
    const about = useDb.getState().threads.filter((t) => t.appointmentId === r.value.id);
    expect(about.map((t) => t.participantId).sort()).toEqual(['front_desk', 'pr_nguyen']);
    expect(about.find((t) => t.participantId === 'front_desk')!.startedBy).toMatchObject({
      kind: 'front_desk',
      name: 'Nadia',
    });
    const ownedBy = (id: string) => about.find((t) => t.participantId === id)!.messages;
    expect(ownedBy('front_desk')).toHaveLength(1);
    expect(ownedBy('pr_nguyen')).toHaveLength(1);
    expect(ownedBy('front_desk')[0]!.sender).toMatchObject({
      kind: 'front_desk',
      role: 'Front desk',
    });
    expect(ownedBy('pr_nguyen')[0]!.sender).toEqual(nguyen);
    for (const t of threadsBefore) {
      expect(useDb.getState().threads.find((x) => x.id === t.id)).toEqual(t);
    }
    expect(ownedBy('front_desk')[0]!.body).toMatch(/has moved to/);
    expect(ownedBy('pr_nguyen')[0]!.body).toMatch(/cancelled your appointment/);
    expect(ownedBy('pr_nguyen')[0]!.body).not.toMatch(/Practitioner unavailable/);
    // One event per change: the appointment toast, not a second "new message" one.
    expect(events).toEqual(['appointment.updated', 'appointment.updated']);
  });

  it('keeps conversations apart by sender and topic, and replies in place', () => {
    const nguyen = {
      kind: 'practitioner' as const,
      id: 'pr_nguyen',
      name: 'Dr. Thomas Nguyen',
      role: 'Dermatologist',
    };
    const db = useDb.getState();
    const a = db.sendMessage(
      {
        patientId: LEA_ID,
        subject: 'Your skin test results',
        body: 'Results are in.',
        sender: nguyen,
      },
      'practice',
    );
    const b = db.sendMessage(
      { patientId: LEA_ID, subject: 'Your new appointment', body: 'See you Monday.' },
      'practice',
    );
    if (!a.ok || !b.ok) throw new Error('send failed');
    expect(a.value.thread.id).not.toBe(b.value.thread.id);
    expect(a.value.thread.startedBy).toEqual(nguyen);
    expect(b.value.thread.startedBy).toMatchObject({ kind: 'front_desk', name: 'Nadia' });
    expect(b.value.message.sender.role).toBe('Front desk');

    const reply = useDb
      .getState()
      .sendMessage({ threadId: a.value.thread.id, body: 'Thank you!' }, 'patient');
    if (!reply.ok) throw new Error('reply failed');
    expect(reply.value.thread.id).toBe(a.value.thread.id);
    expect(reply.value.message.sender).toMatchObject({
      kind: 'patient',
      id: LEA_ID,
      name: 'Léa Martin',
    });
    const stored = useDb.getState().threads.find((t) => t.id === a.value.thread.id)!;
    expect(stored.messages).toHaveLength(2);
    expect(stored.startedBy).toEqual(nguyen);
    // Each conversation belongs to whoever started it on the practice side.
    expect(stored.participantId).toBe('pr_nguyen');
    expect(b.value.thread.participantId).toBe('front_desk');
  });

  it('marks visits the practice books as new until the patient opens them', () => {
    const start = nextLaurentSlot();
    const input = {
      practitionerId: 'pr_laurent',
      patientId: LEA_ID,
      visitTypeId: laurentConsult,
      start,
      mode: 'in_person' as const,
      source: 'phone' as const,
    };
    const byPractice = useDb.getState().createAppointment(input, 'practice');
    if (!byPractice.ok) throw new Error('booking failed');
    expect(byPractice.value.seenByPatient).toBe(false);
    useDb.getState().markAppointmentSeen(byPractice.value.id);
    expect(
      useDb.getState().appointments.find((x) => x.id === byPractice.value.id)!.seenByPatient,
    ).toBe(true);

    const online = useDb.getState().createAppointment(
      {
        ...input,
        start: new Date(start.getTime() + 2 * 3_600_000),
        source: 'online',
        allowOverlap: true,
        allowOutsideHours: true,
      },
      'patient',
    );
    if (!online.ok) throw new Error('booking failed');
    expect(online.value.seenByPatient).toBeUndefined();
  });

  it('threads messages and tracks unread per side', () => {
    const sent = useDb
      .getState()
      .sendMessage(
        { patientId: LEA_ID, subject: 'Question', body: 'Hello', participantId: 'pr_laurent' },
        'patient',
      );
    if (!sent.ok) throw new Error('send failed');
    const thread = useDb.getState().threads.find((t) => t.id === sent.value.thread.id)!;
    expect(thread.messages[0]).toMatchObject({ readByPatient: true, readByPractice: false });
    useDb.getState().markThreadRead(thread.id, 'practice', 'pr_laurent');
    expect(
      useDb.getState().threads.find((t) => t.id === thread.id)!.messages[0]!.readByPractice,
    ).toBe(true);
  });

  it('edits a relative, changes the relation and removes them from the account only', () => {
    const db = useDb.getState();
    const added = db.addRelative(
      {
        firstName: 'Alice',
        lastName: 'Martin',
        birthDate: '2019-03-02',
        sex: 'F',
        carteVitale: false,
      },
      'Child',
    );
    const edited = useDb.getState().updatePatient(added.id, { firstName: 'Alicia' });
    expect(edited.ok && edited.value.firstName).toBe('Alicia');
    useDb.getState().updateRelation(added.id, 'Other');
    expect(useDb.getState().account.relatives.find((r) => r.patientId === added.id)?.relation).toBe(
      'Other',
    );
    useDb.getState().removeRelative(added.id);
    expect(useDb.getState().account.relatives.some((r) => r.patientId === added.id)).toBe(false);
    expect(useDb.getState().patients.some((p) => p.id === added.id)).toBe(true);
    expect(useDb.getState().updatePatient('nope', {}).ok).toBe(false);
  });

  it('deletes only documents the patient uploaded, and unlinks attachments', () => {
    const db = useDb.getState();
    const mine = db.uploadDocument({ patientId: LEA_ID, type: 'other', title: 'Scan' });
    useDb
      .getState()
      .sendMessage(
        { patientId: LEA_ID, subject: 'Scan', body: 'Here it is', attachmentDocId: mine.id },
        'patient',
      );
    expect(useDb.getState().deleteDocument(mine.id).ok).toBe(true);
    expect(useDb.getState().documents.some((d) => d.id === mine.id)).toBe(false);
    expect(
      useDb.getState().threads.some((t) => t.messages.some((m) => m.attachmentDocId === mine.id)),
    ).toBe(false);
    const practiceDoc = useDb.getState().documents.find((d) => d.sharedBy === 'practice')!;
    const refused = useDb.getState().deleteDocument(practiceDoc.id);
    expect(refused.ok).toBe(false);
    expect(!refused.ok && refused.reason).toBe('not_allowed');
  });

  it('starts the demo clock at 08:30 today on fresh data and after a reset', () => {
    useDb.getState().setDemoTime(CLOCK_PRESETS.evening);
    useDb.getState().resetData();
    const clock = getClock();
    expect(clock).toMatchObject({ mode: 'demo', minutes: DEFAULT_DEMO_MINUTES });
    expect(useDb.getState().demo.clock).toEqual(clock);
    const t = now();
    expect(t.toDateString()).toBe(new Date().toDateString());
    expect(t.getHours() * 60 + t.getMinutes()).toBe(DEFAULT_DEMO_MINUTES);
    useDb.getState().setDemoTime(null);
    expect(Math.abs(now().getTime() - Date.now())).toBeLessThan(1000);
  });

  it('keeps statuses set by hand when the clock jumps forward, and rewinds them when it goes back', () => {
    const today = new Date().toDateString();
    const laterToday = useDb
      .getState()
      .appointments.find(
        (a) =>
          a.practitionerId === 'pr_laurent' &&
          a.status === 'booked' &&
          new Date(a.start).toDateString() === today &&
          new Date(a.start).getHours() >= 14,
      )!;
    useDb.getState().setDemoTime(CLOCK_PRESETS.midday);
    // Forward: booked visits before 12:30 moved on, each step in the history.
    const morningVisit = useDb
      .getState()
      .appointments.find(
        (a) =>
          a.practitionerId === 'pr_laurent' &&
          new Date(a.start).toDateString() === today &&
          a.status === 'done',
      )!;
    expect(morningVisit.history.map((e) => e.event)).toEqual(
      expect.arrayContaining(['Marked as arrived', 'Consultation started', 'Marked as done']),
    );
    expect(morningVisit.history.every((e) => Date.parse(e.at) <= now().getTime())).toBe(true);
    // Back to the morning: what happened after 08:30 is undone, invoices follow.
    useDb.getState().setDemoTime(CLOCK_PRESETS.morning);
    const rewound = useDb.getState().appointments.find((a) => a.id === morningVisit.id)!;
    if (Date.parse(rewound.start) > now().getTime()) {
      expect(rewound.status).toBe('booked');
      expect(rewound.arrivedAt).toBeUndefined();
      expect(useDb.getState().invoices.some((i) => i.appointmentId === rewound.id)).toBe(false);
    }
    // A status set by hand is never moved on by the clock.
    expect(laterToday.status).toBe('booked');
    expect(useDb.getState().changeStatus(laterToday.id, 'arrived').ok).toBe(true);
    const arrivedAt = useDb.getState().appointments.find((a) => a.id === laterToday.id)!.arrivedAt;
    for (const minutes of [CLOCK_PRESETS.midday, CLOCK_PRESETS.evening]) {
      useDb.getState().setDemoTime(minutes);
      const kept = useDb.getState().appointments.find((a) => a.id === laterToday.id)!;
      expect(kept).toMatchObject({ status: 'arrived', arrivedAt });
      expect(kept.history.filter((e) => e.event === 'Marked as arrived')).toHaveLength(1);
    }
  });

  it('lets a patient arrive hours early, then start and finish once the time is reached (SDD §10.5)', () => {
    const visit = useDb
      .getState()
      .appointments.find(
        (a) =>
          a.practitionerId === 'pr_laurent' &&
          a.status === 'booked' &&
          new Date(a.start).toDateString() === now().toDateString() &&
          new Date(a.start).getHours() >= 14,
      )!;
    const startMin = new Date(visit.start).getHours() * 60 + new Date(visit.start).getMinutes();
    expect(startMin - DEFAULT_DEMO_MINUTES).toBeGreaterThanOrEqual(5 * 60);
    expect(useDb.getState().changeStatus(visit.id, 'arrived').ok).toBe(true);
    expect(useDb.getState().changeStatus(visit.id, 'in_consultation')).toMatchObject({
      ok: false,
      reason: 'too_early',
    });
    expect(useDb.getState().changeStatus(visit.id, 'done')).toMatchObject({
      ok: false,
      reason: 'invalid_transition',
    });
    // In the waiting room from the moment of arrival.
    const arrived = useDb.getState().appointments.find((a) => a.id === visit.id)!;
    expect(Math.abs(Date.parse(arrived.arrivedAt!) - now().getTime())).toBeLessThan(1000);
    useDb.getState().setDemoTime(startMin + 5);
    expect(useDb.getState().appointments.find((a) => a.id === visit.id)!.status).toBe('arrived');
    expect(useDb.getState().changeStatus(visit.id, 'in_consultation').ok).toBe(true);
    expect(useDb.getState().changeStatus(visit.id, 'done').ok).toBe(true);
    expect(useDb.getState().invoices.some((i) => i.appointmentId === visit.id)).toBe(true);
  });

  it('shares the demo clock with other tabs through the saved data', async () => {
    const saved = JSON.parse(memory.get(STORAGE_KEY)!);
    saved.state.demo.clock = { mode: 'demo', minutes: CLOCK_PRESETS.afternoon, setAt: Date.now() };
    memory.set(STORAGE_KEY, JSON.stringify(saved));
    await useDb.persist.rehydrate();
    expect(now().getHours() * 60 + now().getMinutes()).toBe(CLOCK_PRESETS.afternoon);
    // Data seeded on an earlier day starts over at 08:30.
    saved.state.seededOn = '2000-01-01';
    memory.set(STORAGE_KEY, JSON.stringify(saved));
    await useDb.persist.rehydrate();
    expect(useDb.getState().demo.clock).toMatchObject({ minutes: DEFAULT_DEMO_MINUTES });
  });

  it('repairs saved data with statuses on future days when it migrates (version 4 → 6)', async () => {
    const { DB_VERSION } = await import('../store');
    const saved = JSON.parse(memory.get(STORAGE_KEY)!);
    const { dayKey } = await import('@/shared/lib/format');
    const future = saved.state.appointments.find(
      (a: { start: string; status: string }) =>
        dayKey(a.start) > dayKey(new Date()) && a.status === 'booked',
    );
    const later = laterTodayVisit();
    Object.assign(future, {
      status: 'done',
      arrivedAt: future.start,
      history: [...future.history, { at: future.start, event: 'Marked as done', by: 'practice' }],
    });
    const laterSaved = saved.state.appointments.find((a: { id: string }) => a.id === later.id);
    laterSaved.status = 'in_consultation';
    saved.state.invoices.push({
      id: 'inv_bad',
      appointmentId: future.id,
      amountEur: 30,
      method: 'Card',
      status: 'paid',
      documentId: 'doc_bad',
    });
    saved.state.documents.push({
      id: 'doc_bad',
      patientId: future.patientId,
      type: 'invoice',
      title: 'Invoice',
      date: future.start,
      sharedBy: 'practice',
      seenByPatient: false,
    });
    // Version 4 had no `auto` flag on the clock's own status steps.
    for (const a of saved.state.appointments)
      for (const e of a.history as Array<{ auto?: boolean }>) delete e.auto;
    const started = saved.state.appointments.find(
      (a: { start: string; status: string }) =>
        new Date(a.start).toDateString() === new Date().toDateString() &&
        ['arrived', 'in_consultation'].includes(a.status),
    );
    expect(started).toBeTruthy();
    saved.state.version = 4;
    saved.version = 4;
    memory.set(STORAGE_KEY, JSON.stringify(saved));
    await useDb.persist.rehydrate();

    const s = useDb.getState();
    expect(s.version).toBe(DB_VERSION);
    const repaired = s.appointments.find((a) => a.id === future.id)!;
    expect(repaired.status).toBe('booked');
    expect(repaired.arrivedAt).toBeUndefined();
    expect(repaired.history.some((e) => e.event === 'Marked as done')).toBe(false);
    expect(s.invoices.some((i) => i.appointmentId === future.id)).toBe(false);
    expect(s.documents.some((d) => d.id === 'doc_bad')).toBe(false);
    expect(s.appointments.find((a) => a.id === later.id)!.status).toBe('booked');
    // The rest of the demo's data is kept, not reseeded.
    expect(s.appointments).toHaveLength(saved.state.appointments.length);
    // The clock's old steps are recognised, so it keeps moving those visits on.
    useDb.getState().setDemoTime(CLOCK_PRESETS.evening);
    expect(useDb.getState().appointments.find((a) => a.id === started.id)!.status).toBe('done');
  });

  it('jumps to a time of day and re-derives today’s statuses', () => {
    useDb.getState().setDemoTime(CLOCK_PRESETS.evening);
    const today = new Date().toDateString();
    const laurentToday = useDb
      .getState()
      .appointments.filter(
        (a) => a.practitionerId === 'pr_laurent' && new Date(a.start).toDateString() === today,
      );
    expect(
      laurentToday.every((a) =>
        ['done', 'no_show', 'cancelled_patient', 'cancelled_practice'].includes(a.status),
      ),
    ).toBe(true);
    useDb.getState().setDemoTime(CLOCK_PRESETS.morning);
    expect(
      useDb
        .getState()
        .appointments.some(
          (a) => a.status === 'booked' && new Date(a.start).toDateString() === today,
        ),
    ).toBe(true);
  });

  it('refuses a time block over booked appointments unless forced', () => {
    const start = nextLaurentSlot();
    useDb.getState().createAppointment(
      {
        practitionerId: 'pr_laurent',
        patientId: LEA_ID,
        visitTypeId: laurentConsult,
        start,
        mode: 'in_person',
        source: 'online',
      },
      'patient',
    );
    const block = {
      practitionerId: 'pr_laurent',
      start: start.toISOString(),
      end: new Date(start.getTime() + 3_600_000).toISOString(),
      reason: 'Meeting',
    };
    expect(useDb.getState().addTimeBlock(block)).toMatchObject({ ok: false, reason: 'conflict' });
    expect(useDb.getState().addTimeBlock(block, { force: true }).ok).toBe(true);
  });

  it('creates a pending invoice when an appointment is marked as done (SDD §10.5)', () => {
    const visit = laterTodayVisit();
    const id = visit.id;
    const before = useDb.getState().invoices.length;
    useDb.getState().changeStatus(id, 'arrived');
    clockTo(new Date(visit.start));
    expect(useDb.getState().changeStatus(id, 'in_consultation').ok).toBe(true);
    expect(useDb.getState().invoices).toHaveLength(before);
    expect(useDb.getState().changeStatus(id, 'done').ok).toBe(true);
    const s = useDb.getState();
    expect(s.invoices).toHaveLength(before + 1);
    const invoice = s.invoices.find((inv) => inv.appointmentId === id);
    expect(invoice).toMatchObject({ status: 'pending' });
    expect(invoicesForPatient(s, visit.patientId)[0]?.appointmentId).toBe(id);
  });

  it('keeps today’s invoices in step with time-of-day jumps', () => {
    const today = new Date().toDateString();
    const practice = new Set(
      useDb
        .getState()
        .practitioners.filter((p) => p.practiceId === MAIN_PRACTICE_ID)
        .map((p) => p.id),
    );
    const todays = () =>
      useDb
        .getState()
        .appointments.filter(
          (a) => practice.has(a.practitionerId) && new Date(a.start).toDateString() === today,
        );
    const invoiced = () => new Set(useDb.getState().invoices.map((inv) => inv.appointmentId));

    useDb.getState().setDemoTime(CLOCK_PRESETS.evening);
    const done = todays().filter((a) => a.status === 'done');
    expect(done.length).toBeGreaterThan(0);
    expect(done.every((a) => invoiced().has(a.id))).toBe(true);

    useDb.getState().setDemoTime(CLOCK_PRESETS.morning);
    const notDone = todays().filter((a) => a.status !== 'done');
    expect(notDone.some((a) => invoiced().has(a.id))).toBe(false);
  });

  it('updates the practice, practitioners and invoices (Settings, Billing)', () => {
    const db = useDb.getState();
    expect(db.updatePractice(MAIN_PRACTICE_ID, { openingNote: 'Lift to the 3rd floor.' }).ok).toBe(
      true,
    );
    expect(useDb.getState().practices.find((p) => p.id === MAIN_PRACTICE_ID)?.openingNote).toBe(
      'Lift to the 3rd floor.',
    );
    expect(db.updatePractitioner('pr_laurent', { acceptsNewPatients: false }).ok).toBe(true);
    expect(
      useDb.getState().practitioners.find((p) => p.id === 'pr_laurent')?.acceptsNewPatients,
    ).toBe(false);
    const invoice = useDb.getState().invoices[0]!;
    const paid = useDb.getState().updateInvoice(invoice.id, { status: 'paid', method: 'Cash' });
    expect(paid).toMatchObject({ ok: true, value: { status: 'paid', method: 'Cash' } });
    expect(useDb.getState().updateInvoice('nope', { status: 'paid' }).ok).toBe(false);
    expect(useDb.getState().updatePatient(LEA_ID, { notes: 'Allergy: penicillin' }).ok).toBe(true);
    expect(useDb.getState().patients.find((p) => p.id === LEA_ID)?.notes).toBe(
      'Allergy: penicillin',
    );
  });

  it('shares a paid invoice with the patient once and logs it in the visit (SDD §10.5)', () => {
    const events: string[] = [];
    const off = onSyncEvent((e) => events.push(e.type));
    const pending = useDb.getState().invoices.find((i) => i.status === 'pending')!;
    const visit = useDb.getState().appointments.find((a) => a.id === pending.appointmentId)!;
    const docsBefore = useDb.getState().documents.length;

    const res = useDb.getState().updateInvoice(pending.id, { status: 'paid', method: 'Card' });
    expect(res).toMatchObject({ ok: true, value: { status: 'paid', method: 'Card' } });
    const s = useDb.getState();
    const invoice = s.invoices.find((i) => i.id === pending.id)!;
    const doc = s.documents.find((d) => d.id === invoice.documentId);
    expect(doc).toMatchObject({
      patientId: visit.patientId,
      practitionerId: visit.practitionerId,
      type: 'invoice',
      sharedBy: 'practice',
      seenByPatient: false,
    });
    expect(s.documents).toHaveLength(docsBefore + 1);
    expect(s.appointments.find((a) => a.id === visit.id)?.history.at(-1)).toMatchObject({
      event: 'Invoice paid (Card)',
      by: 'practice',
    });
    expect(events).toEqual(['document.shared']);

    // Reimbursing or editing a paid invoice shares nothing more.
    useDb.getState().updateInvoice(pending.id, { status: 'reimbursed' });
    useDb.getState().updateInvoice(pending.id, { method: 'Cash' });
    expect(useDb.getState().documents).toHaveLength(docsBefore + 1);
    expect(events).toEqual(['document.shared']);
    off();
  });

  it('emits call.ended when the practice ends a video call', () => {
    const events: string[] = [];
    const off = onSyncEvent((e) => events.push(e.type));
    useDb.getState().endCall('apt_x');
    off();
    expect(events).toEqual(['call.ended']);
  });
});
