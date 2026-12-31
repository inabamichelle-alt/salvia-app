/**
 * The shared mock backend (SDD §10.5): one Zustand store persisted in
 * localStorage ("salvia-db-v1") and used by both apps.
 *
 * Actions that can be refused return a Result instead of throwing; every
 * appointment change is added to its history; changes emit sync events.
 *
 * Reading derived data: select a raw table and derive with useMemo, e.g.
 *   const appointments = useDb((s) => s.appointments);
 *   const today = useMemo(() => appointmentsOnDay(appointments, now()), [appointments]);
 * Selecting a freshly built array directly would re-render forever in Zustand 5.
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { addMinutes } from 'date-fns';
import { dayKey, formatDateTimeLong } from '@/shared/lib/format';
import { uid } from '@/shared/lib/ids';
import { defaultClock, demoClockAt, isClock, now, realClock, setClock } from './clock';
import { flagClockSteps, repairStatuses, STATUS_EVENTS, syncTodayStatuses } from './dayStatuses';
import { emit } from './events';
import { DB_VERSION, generateSeed, MAIN_PRACTICE_ID } from './seed';
import {
  invoiceDocumentTitle,
  invoicePaidEvent,
  pendingInvoiceFor,
  reconcileTodayInvoices,
} from './invoices';
import { findConflicts, isWithinOpeningHours } from './slots';
import { checkTransition, isCancelled } from './transitions';
import { practitionerName } from './selectors';
import { canAccessThread } from './access';
import { FRONT_DESK_SENDER, participantOf, participantSender, patientAuthor } from './senders';
import type {
  Appointment,
  AppointmentSource,
  AppointmentStatus,
  BookingSettings,
  DbData,
  DemoState,
  DocumentType,
  HealthDocument,
  ID,
  Invoice,
  Message,
  MessageSender,
  ParticipantId,
  Patient,
  Practice,
  Practitioner,
  Relation,
  Result,
  Side,
  Thread,
  TimeBlock,
  TimeRange,
  VisitMode,
  VisitType,
  Weekday,
} from './types';

export const STORAGE_KEY = 'salvia-db-v1';
export { DB_VERSION };

export type BookingFailure =
  'conflict' | 'outside_hours' | 'not_found' | 'invalid_transition' | 'too_early' | 'future_day';

export interface NewAppointment {
  practitionerId: ID;
  patientId: ID;
  visitTypeId: ID;
  start: string | Date;
  mode: VisitMode;
  source: AppointmentSource;
  patientMessage?: string;
  internalNote?: string;
  /** Front desk may book outside opening hours (e.g. squeezing in an urgent visit). */
  allowOutsideHours?: boolean;
  /** Front desk may overbook on purpose ("Book anyway", SDD §7.5). Never set by the patient app. */
  allowOverlap?: boolean;
  /** (added) Patient opted in to reminders when booking online; recorded in the history. */
  remindersAccepted?: boolean;
}

/** (added) Who at the practice made a change, for the message the patient receives. */
export interface StaffOptions {
  /** Defaults to the front desk. */
  sender?: MessageSender;
}

export type NewPatient = Omit<Patient, 'id' | 'tags' | 'practiceIds'> &
  Partial<Pick<Patient, 'tags' | 'practiceIds'>>;

export interface DbActions {
  // Appointments
  createAppointment: (input: NewAppointment, by: Side) => Result<Appointment, BookingFailure>;
  updateAppointment: (
    id: ID,
    patch: Partial<Pick<Appointment, 'internalNote' | 'patientMessage' | 'mode' | 'visitTypeId'>>,
    by: Side,
  ) => Result<Appointment, BookingFailure>;
  cancelAppointment: (
    id: ID,
    by: Side,
    reason?: string,
    options?: StaffOptions,
  ) => Result<Appointment, BookingFailure>;
  rescheduleAppointment: (
    id: ID,
    start: string | Date,
    by: Side,
    options?: StaffOptions & {
      practitionerId?: ID;
      allowOutsideHours?: boolean;
      allowOverlap?: boolean;
    },
  ) => Result<Appointment, BookingFailure>;
  /** (added) The patient opened a visit the practice booked for them: the "New" badge goes. */
  markAppointmentSeen: (id: ID) => void;
  changeStatus: (id: ID, to: AppointmentStatus, by?: Side) => Result<Appointment, BookingFailure>;
  startCall: (appointmentId: ID) => void;
  /** (added) The practice ended the video call: the patient's call screen moves on. */
  endCall: (appointmentId: ID) => void;
  // Patients
  createPatient: (input: NewPatient) => Patient;
  /**
   * The patient app adds a relative to the account (SDD §6.3): a new patient record at
   * the account holder's practices, linked to the holder, "New" in Salvia Pro, and a
   * `patient.created` event so every Salvia Pro tab hears about it.
   */
  addRelative: (input: NewPatient, relation: Relation) => Patient;
  /** (added) A Salvia Pro profile opened a patient file: its "New" badge goes for that profile. */
  markPatientSeen: (patientId: ID, profileId: ID) => void;
  /** (added) Edit a patient's own details (patient app: profile and relatives). */
  updatePatient: (
    id: ID,
    patch: Partial<
      Pick<
        Patient,
        | 'firstName'
        | 'lastName'
        | 'birthDate'
        | 'sex'
        | 'phone'
        | 'email'
        | 'carteVitale'
        | 'notes'
        | 'tags'
        | 'address'
      >
    >,
  ) => Result<Patient, 'not_found'>;
  /** (added) Change how a relative is related to the account holder. */
  updateRelation: (patientId: ID, relation: Relation) => void;
  /** (added) Take a relative off the account. Their practice file (Patient) stays, unlinked. */
  removeRelative: (patientId: ID) => void;
  // Messages
  /**
   * With `threadId`, a reply in that conversation; without, a new conversation.
   * Confidentiality (SDD §6.2): each conversation has one practice-side participant.
   * - Practice: `sender` is the profile writing. A new conversation belongs to it; a
   *   reply is refused ("forbidden") unless it is the conversation's participant.
   *   Without a sender, a new conversation goes to the front desk and a reply is
   *   signed by the participant (demo tools).
   * - Patient: a new conversation needs `participantId` (who they write to); a reply
   *   always goes to the conversation's participant. Signed by the account holder.
   */
  sendMessage: (
    input: {
      threadId?: ID;
      practiceId?: ID;
      patientId?: ID;
      subject?: string;
      body: string;
      attachmentDocId?: ID;
      sender?: MessageSender;
      participantId?: ParticipantId;
    },
    from: Side,
  ) => Result<{ thread: Thread; message: Message }, 'not_found' | 'forbidden'>;
  /**
   * The patient, or the practice-side participant (`profileId`), has read the
   * conversation. Anyone else at the practice changes nothing.
   */
  markThreadRead: (threadId: ID, side: Side, profileId?: ParticipantId) => void;
  // Documents
  shareDocument: (input: {
    patientId: ID;
    type: DocumentType;
    title: string;
    practitionerId?: ID;
  }) => HealthDocument;
  uploadDocument: (input: { patientId: ID; type: DocumentType; title: string }) => HealthDocument;
  markDocumentSeen: (id: ID) => void;
  /** (added) Delete a document the patient uploaded. Practice documents can't be deleted. */
  deleteDocument: (id: ID) => Result<HealthDocument, 'not_found' | 'not_allowed'>;
  // Settings
  saveVisitType: (visitType: Omit<VisitType, 'id'> & { id?: ID }) => VisitType;
  deleteVisitType: (id: ID) => void;
  updateWeeklyHours: (practitionerId: ID, weekday: Weekday, ranges: TimeRange[]) => void;
  addTimeBlock: (
    input: Omit<TimeBlock, 'id'>,
    options?: { force?: boolean },
  ) => Result<TimeBlock, 'conflict'>;
  removeTimeBlock: (id: ID) => void;
  updateBookingSettings: (
    practiceId: ID,
    patch: Partial<Omit<BookingSettings, 'practiceId'>>,
  ) => void;
  /** (added) Practice profile shown to patients (Settings → Practice profile). */
  updatePractice: (
    id: ID,
    patch: Partial<
      Pick<Practice, 'address' | 'postcode' | 'city' | 'phone' | 'openingNote' | 'paymentMethods'>
    >,
  ) => Result<Practice, 'not_found'>;
  /** (added) A practitioner's public profile and booking rules. */
  updatePractitioner: (
    id: ID,
    patch: Partial<
      Pick<Practitioner, 'bio' | 'languages' | 'acceptsNewPatients' | 'teleconsultation' | 'sector'>
    >,
  ) => Result<Practitioner, 'not_found'>;
  /**
   * (added) Billing: mark an invoice paid or reimbursed, or change the payment method.
   * Pending → Paid also adds a history entry to the visit and shares the invoice with
   * the patient as an "Invoice" document, once (SDD §10.5).
   */
  updateInvoice: (
    id: ID,
    patch: Partial<Pick<Invoice, 'status' | 'method'>>,
  ) => Result<Invoice, 'not_found'>;
  // Demo
  resetData: () => void;
  /**
   * Demo clock (SDD §10.5): `minutes` after midnight starts the demo clock at that time
   * today; `null` uses the real time. Today's statuses follow (see dayStatuses.ts).
   */
  setDemoTime: (minutes: number | null) => void;
  setFailNextRequest: (fail: boolean) => void;
}

export type DbState = DbData & { demo: DemoState } & DbActions;

const initialDemo = (): DemoState => ({ clock: defaultClock(), failNextRequest: false });

const iso = (d: string | Date) =>
  typeof d === 'string' ? new Date(d).toISOString() : d.toISOString();

const fail = <R extends string>(reason: R, message: string) => ({
  ok: false as const,
  reason,
  message,
});

/** Data-only part of the state, for persistence and validation. */
function pickData(s: DbData & { demo: DemoState }): DbData & { demo: DemoState } {
  return {
    version: s.version,
    seededOn: s.seededOn,
    practices: s.practices,
    practitioners: s.practitioners,
    visitTypes: s.visitTypes,
    weeklyHours: s.weeklyHours,
    timeBlocks: s.timeBlocks,
    bookingSettings: s.bookingSettings,
    patients: s.patients,
    account: s.account,
    appointments: s.appointments,
    threads: s.threads,
    documents: s.documents,
    invoices: s.invoices,
    demo: s.demo,
  };
}

const TABLES = [
  'practices',
  'practitioners',
  'visitTypes',
  'weeklyHours',
  'timeBlocks',
  'bookingSettings',
  'patients',
  'appointments',
  'threads',
  'documents',
  'invoices',
] as const;

/** Shape check for persisted data of any version. */
function hasDataShape(value: unknown): value is DbData & { demo?: Partial<DemoState> } {
  if (!value || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.seededOn === 'string' &&
    TABLES.every((t) => Array.isArray(v[t])) &&
    !!v.account &&
    typeof v.account === 'object'
  );
}

/** Shape check for persisted data: anything unexpected means "reseed". */
export function isValidData(value: unknown): value is DbData & { demo?: DemoState } {
  return hasDataShape(value) && value.version === DB_VERSION;
}

/**
 * Saved data from an earlier version (SDD §10.5). It is repaired in place,
 * keeping the demo's changes: an appointment on a future day loses any visit status (and
 * its invoice and invoice document), one later today can at most be Arrived, and today
 * is brought in line with the clock. Version 3 had no demo clock: it starts at 08:30.
 * Before version 6, today's status steps weren't flagged as the clock's (`auto`).
 * Before version 7, relatives added in the patient app had no practice file and no link
 * to the account holder (see linkRelatives). Anything older or malformed is reseeded.
 */
export function migrateData(persisted: unknown, version: number): DbData & { demo: DemoState } {
  if (version < 3 || !hasDataShape(persisted)) return freshData();
  const saved = persisted.demo?.clock;
  const demo: DemoState = {
    clock: isClock(saved) ? saved : defaultClock(),
    failNextRequest: false,
  };
  setClock(demo.clock);
  const t = now();
  const flagged =
    version < 6
      ? { ...persisted, appointments: flagClockSteps(persisted.appointments, t) }
      : persisted;
  const linked = version < 7 ? linkRelatives(flagged, t) : flagged;
  const repaired = repairStatuses(linked, t);
  const appointments = syncTodayStatuses(repaired.appointments, repaired.invoices, t);
  const invoices = reconcileTodayInvoices({ ...repaired, appointments }, t, MAIN_PRACTICE_ID);
  return { ...pickData({ ...repaired, appointments, invoices, demo }), version: DB_VERSION };
}

/**
 * Version 7 (SDD §6.3): every relative on the account gets a patient record at the
 * account holder's practices, linked to the holder with the relation ("Partner" is now
 * "Spouse"). A relative that had no practice file yet is "New" in Salvia Pro.
 */
function linkRelatives<T extends Pick<DbData, 'patients' | 'account'>>(data: T, t: Date): T {
  const asRelation = (r: string): Relation =>
    r === 'Partner'
      ? 'Spouse'
      : ((['Spouse', 'Child', 'Parent', 'Other'] as const).find((x) => x === r) ?? 'Other');
  const relatives = data.account.relatives.map((r) => ({ ...r, relation: asRelation(r.relation) }));
  const holderId = data.account.holderPatientId;
  const holderPractices = data.patients.find((p) => p.id === holderId)?.practiceIds ?? [];
  const practices = holderPractices.length ? holderPractices : [MAIN_PRACTICE_ID];
  const patients = data.patients.map((p) => {
    const link = relatives.find((r) => r.patientId === p.id);
    if (!link) return p;
    const missing = practices.filter((id) => !p.practiceIds.includes(id));
    return {
      ...p,
      accountLink: { holderId, relation: link.relation },
      ...(missing.length && {
        practiceIds: [...p.practiceIds, ...missing],
        fromApp: p.fromApp ?? { at: t.toISOString(), seenBy: [] },
      }),
    };
  });
  return { ...data, patients, account: { ...data.account, relatives } };
}

/**
 * Fresh data with the demo clock back at its default (08:30 today, SDD §10.5): used for
 * a first visit, "Reset all data" and a new day. Today's statuses match that time.
 */
export function freshData(): DbData & { demo: DemoState } {
  const demo = initialDemo();
  setClock(demo.clock);
  return { ...generateSeed(now()), demo };
}

export const useDb = create<DbState>()(
  persist(
    (set, get) => {
      /** Replace one appointment and emit the matching event. */
      const commitAppointment = (next: Appointment) => {
        set((s) => ({ appointments: s.appointments.map((a) => (a.id === next.id ? next : a)) }));
      };

      const findAppointment = (id: ID) => get().appointments.find((a) => a.id === id);

      /**
       * SDD §6.3: when the practice cancels or moves a visit, the patient also gets a message,
       * signed by whoever made the change. It goes to the conversation about that visit (a new
       * one the first time), never into an unrelated conversation. No extra event: the
       * appointment event already shows a toast, and the unread badge follows the synced store.
       */
      const notifyPatientOfChange = (
        appointment: Appointment,
        body: string,
        sender: MessageSender = FRONT_DESK_SENDER,
      ) => {
        const s = get();
        const practitioner = s.practitioners.find((p) => p.id === appointment.practitionerId);
        const practiceId = practitioner?.practiceId ?? MAIN_PRACTICE_ID;
        const message: Message = {
          id: uid('msg'),
          from: 'practice',
          body,
          sentAt: now().toISOString(),
          readByPatient: false,
          readByPractice: true,
          sender,
        };
        // Owned by whoever made the change (SDD §6.2): their conversation about this visit.
        const participantId = participantOf(sender) ?? FRONT_DESK_SENDER.id!;
        const thread = s.threads.find(
          (t) => t.appointmentId === appointment.id && t.participantId === participantId,
        );
        if (thread) {
          set((st) => ({
            threads: st.threads.map((t) =>
              t.id === thread.id ? { ...t, messages: [...t.messages, message] } : t,
            ),
          }));
        } else {
          const created: Thread = {
            id: uid('thr'),
            practiceId,
            patientId: appointment.patientId,
            subject: `Your appointment with ${practitionerName(practitioner)}`,
            messages: [message],
            startedBy: sender,
            participantId,
            appointmentId: appointment.id,
          };
          set((st) => ({ threads: [created, ...st.threads] }));
        }
      };
      const withWhom = (a: Appointment) =>
        practitionerName(get().practitioners.find((p) => p.id === a.practitionerId));

      const checkSlot = (
        practitionerId: ID,
        start: string,
        end: string,
        options: { excludeAppointmentId?: ID; allowOutsideHours?: boolean; allowOverlap?: boolean },
      ) => {
        const s = get();
        const conflicts = findConflicts(s, {
          practitionerId,
          start,
          end,
          excludeAppointmentId: options.excludeAppointmentId,
        });
        if (!options.allowOverlap && (conflicts.appointments.length || conflicts.blocks.length)) {
          return fail(
            'conflict' as const,
            'This time is no longer available. Please choose another slot.',
          );
        }
        if (!options.allowOutsideHours && !isWithinOpeningHours(s, practitionerId, start, end)) {
          return fail('outside_hours' as const, 'This time is outside opening hours.');
        }
        return null;
      };

      return {
        ...freshData(),

        createAppointment: (input, by) => {
          const s = get();
          const visitType = s.visitTypes.find((v) => v.id === input.visitTypeId);
          if (!visitType || !s.patients.some((p) => p.id === input.patientId)) {
            return fail('not_found', 'This visit type or patient no longer exists.');
          }
          const start = iso(input.start);
          const end = addMinutes(new Date(start), visitType.durationMin).toISOString();
          const problem = checkSlot(input.practitionerId, start, end, {
            allowOutsideHours: input.allowOutsideHours,
            allowOverlap: input.allowOverlap,
          });
          if (problem) return problem;
          const createdAt = now().toISOString();
          const label =
            input.source === 'online'
              ? 'Booked online'
              : input.source === 'phone'
                ? 'Booked by phone'
                : 'Walk-in';
          const appointment: Appointment = {
            id: uid('apt'),
            practitionerId: input.practitionerId,
            patientId: input.patientId,
            visitTypeId: input.visitTypeId,
            start,
            end,
            mode: input.mode,
            status: 'booked',
            source: input.source,
            createdAt,
            history: [{ at: createdAt, event: label, by }],
          };
          // Booked by the practice for someone on a patient account: "New" until opened.
          if (by === 'practice') appointment.seenByPatient = false;
          if (input.patientMessage) appointment.patientMessage = input.patientMessage;
          if (input.internalNote) appointment.internalNote = input.internalNote;
          if (input.remindersAccepted) {
            appointment.history.push({ at: createdAt, event: 'Reminders accepted', by });
          }
          // Booking with a new practice opens a file there (SDD §6.3: the patient appears in Patients).
          const practiceId = s.practitioners.find((p) => p.id === input.practitionerId)?.practiceId;
          set((st) => ({
            appointments: [...st.appointments, appointment].sort((a, b) =>
              a.start.localeCompare(b.start),
            ),
            patients:
              practiceId &&
              st.patients.some(
                (p) => p.id === input.patientId && !p.practiceIds.includes(practiceId),
              )
                ? st.patients.map((p) =>
                    p.id === input.patientId
                      ? { ...p, practiceIds: [...p.practiceIds, practiceId] }
                      : p,
                  )
                : st.patients,
          }));
          emit({ type: 'appointment.created', from: by, appointmentId: appointment.id });
          return { ok: true, value: appointment };
        },

        updateAppointment: (id, patch, by) => {
          const current = findAppointment(id);
          if (!current) return fail('not_found', 'This appointment no longer exists.');
          let end = current.end;
          if (patch.visitTypeId && patch.visitTypeId !== current.visitTypeId) {
            const vt = get().visitTypes.find((v) => v.id === patch.visitTypeId);
            if (!vt) return fail('not_found', 'This visit type no longer exists.');
            end = addMinutes(new Date(current.start), vt.durationMin).toISOString();
            const problem = checkSlot(current.practitionerId, current.start, end, {
              excludeAppointmentId: id,
              allowOutsideHours: true,
            });
            if (problem) return problem;
          }
          const next: Appointment = {
            ...current,
            ...patch,
            end,
            history: [
              ...current.history,
              { at: now().toISOString(), event: 'Details updated', by },
            ],
          };
          commitAppointment(next);
          emit({ type: 'appointment.updated', from: by, appointmentId: id, change: 'details' });
          return { ok: true, value: next };
        },

        cancelAppointment: (id, by, reason, options = {}) => {
          const current = findAppointment(id);
          if (!current) return fail('not_found', 'This appointment no longer exists.');
          const to: AppointmentStatus =
            by === 'patient' ? 'cancelled_patient' : 'cancelled_practice';
          const check = checkTransition(current, to, now());
          if (!check.ok) return check;
          const event = STATUS_EVENTS[to]! + (reason ? `: ${reason}` : '');
          const next: Appointment = {
            ...current,
            status: to,
            history: [...current.history, { at: now().toISOString(), event, by }],
          };
          commitAppointment(next);
          if (by === 'practice') {
            notifyPatientOfChange(
              next,
              `The practice cancelled your appointment with ${withWhom(next)} on ${formatDateTimeLong(next.start)}. You can book a new time in the app. We’re sorry for the change.`,
              options.sender,
            );
          }
          emit({ type: 'appointment.updated', from: by, appointmentId: id, change: 'cancelled' });
          return { ok: true, value: next };
        },

        rescheduleAppointment: (id, startInput, by, options = {}) => {
          const current = findAppointment(id);
          if (!current) return fail('not_found', 'This appointment no longer exists.');
          if (current.status !== 'booked') {
            return fail('invalid_transition', 'Only a booked appointment can be moved.');
          }
          const practitionerId = options.practitionerId ?? current.practitionerId;
          const duration = Date.parse(current.end) - Date.parse(current.start);
          const start = iso(startInput);
          const end = new Date(Date.parse(start) + duration).toISOString();
          const problem = checkSlot(practitionerId, start, end, {
            excludeAppointmentId: id,
            allowOutsideHours: options.allowOutsideHours,
            allowOverlap: options.allowOverlap,
          });
          if (problem) return problem;
          const next: Appointment = {
            ...current,
            practitionerId,
            start,
            end,
            history: [
              ...current.history,
              { at: now().toISOString(), event: `Moved to ${formatDateTimeLong(start)}`, by },
            ],
          };
          set((s) => ({
            appointments: s.appointments
              .map((a) => (a.id === id ? next : a))
              .sort((a, b) => a.start.localeCompare(b.start)),
          }));
          if (by === 'practice') {
            notifyPatientOfChange(
              next,
              `Your appointment with ${withWhom(next)} has moved to ${formatDateTimeLong(next.start)}.` +
                ' If this time doesn’t suit you, you can reschedule or cancel it in the app.',
              options.sender,
            );
          }
          emit({ type: 'appointment.updated', from: by, appointmentId: id, change: 'rescheduled' });
          return { ok: true, value: next };
        },

        changeStatus: (id, to, by = 'practice') => {
          const current = findAppointment(id);
          if (!current) return fail('not_found', 'This appointment no longer exists.');
          const t = now();
          const check = checkTransition(current, to, t);
          if (!check.ok) return check;
          const next: Appointment = {
            ...current,
            status: to,
            history: [
              ...current.history,
              { at: t.toISOString(), event: STATUS_EVENTS[to] ?? to, by },
            ],
          };
          if (to === 'arrived') next.arrivedAt = t.toISOString();
          commitAppointment(next);
          // SDD §10.5: Done creates a pending invoice (once per appointment).
          if (to === 'done' && !get().invoices.some((inv) => inv.appointmentId === id)) {
            set((s) => ({ invoices: [...s.invoices, pendingInvoiceFor(s, next)] }));
          }
          emit({
            type: 'appointment.updated',
            from: by,
            appointmentId: id,
            change: isCancelled(to) ? 'cancelled' : 'status',
          });
          return { ok: true, value: next };
        },

        markAppointmentSeen: (id) => {
          if (findAppointment(id)?.seenByPatient !== false) return;
          set((s) => ({
            appointments: s.appointments.map((a) =>
              a.id === id ? { ...a, seenByPatient: true } : a,
            ),
          }));
        },

        startCall: (appointmentId) => {
          emit({ type: 'call.started', from: 'practice', appointmentId });
        },

        endCall: (appointmentId) => {
          emit({ type: 'call.ended', from: 'practice', appointmentId });
        },

        createPatient: (input) => {
          const patient: Patient = {
            ...input,
            id: uid('pat'),
            tags: input.tags ?? [],
            practiceIds: input.practiceIds ?? [MAIN_PRACTICE_ID],
          };
          set((s) => ({ patients: [...s.patients, patient] }));
          return patient;
        },

        addRelative: (input, relation) => {
          const s = get();
          const holderId = s.account.holderPatientId;
          // The relative joins the practices that know the account holder (SDD §6.3).
          const holderPractices = s.patients.find((p) => p.id === holderId)?.practiceIds ?? [];
          const patient = get().createPatient({
            ...input,
            practiceIds:
              input.practiceIds ?? (holderPractices.length ? [...holderPractices] : undefined),
            accountLink: { holderId, relation },
            fromApp: { at: now().toISOString(), seenBy: [] },
          });
          set((st) => ({
            account: {
              ...st.account,
              relatives: [...st.account.relatives, { patientId: patient.id, relation }],
            },
          }));
          emit({ type: 'patient.created', from: 'patient', patientId: patient.id });
          return patient;
        },

        markPatientSeen: (patientId, profileId) => {
          const patient = get().patients.find((p) => p.id === patientId);
          if (!patient?.fromApp || patient.fromApp.seenBy.includes(profileId)) return;
          set((s) => ({
            patients: s.patients.map((p) =>
              p.id === patientId && p.fromApp
                ? { ...p, fromApp: { ...p.fromApp, seenBy: [...p.fromApp.seenBy, profileId] } }
                : p,
            ),
          }));
        },

        updatePatient: (id, patch) => {
          const current = get().patients.find((p) => p.id === id);
          if (!current) return fail('not_found', 'This person no longer exists.');
          const next: Patient = { ...current, ...patch };
          set((s) => ({ patients: s.patients.map((p) => (p.id === id ? next : p)) }));
          return { ok: true, value: next };
        },

        updateRelation: (patientId, relation) =>
          set((s) => ({
            account: {
              ...s.account,
              relatives: s.account.relatives.map((r) =>
                r.patientId === patientId ? { ...r, relation } : r,
              ),
            },
            patients: s.patients.map((p) =>
              p.id === patientId && p.accountLink
                ? { ...p, accountLink: { ...p.accountLink, relation } }
                : p,
            ),
          })),

        removeRelative: (patientId) =>
          set((s) => ({
            account: {
              ...s.account,
              relatives: s.account.relatives.filter((r) => r.patientId !== patientId),
            },
            patients: s.patients.map((p) => {
              if (p.id !== patientId || !p.accountLink) return p;
              const unlinked = { ...p };
              delete unlinked.accountLink;
              return unlinked;
            }),
          })),

        sendMessage: (input, from) => {
          const s = get();
          const sentAt = now().toISOString();
          let thread = input.threadId ? s.threads.find((t) => t.id === input.threadId) : undefined;
          if (input.threadId && !thread)
            return fail('not_found', 'This conversation no longer exists.');
          const patientId = thread?.patientId ?? input.patientId;
          if (!patientId) return fail('not_found', 'Choose who this message is for.');

          // Who is on the practice side, and who signs.
          let participantId: ParticipantId;
          let sender: MessageSender;
          if (from === 'practice') {
            const writer = input.sender ? participantOf(input.sender) : undefined;
            if (thread) {
              if (writer && !canAccessThread(thread, writer)) {
                return fail('forbidden', 'You don’t have access to this conversation.');
              }
              participantId = thread.participantId;
              sender =
                input.sender ??
                participantSender(s.practitioners, participantId, thread.practiceId);
            } else {
              sender = input.sender ?? FRONT_DESK_SENDER;
              participantId = writer ?? FRONT_DESK_SENDER.id!;
            }
          } else {
            sender = patientAuthor(s, patientId);
            if (thread) participantId = thread.participantId;
            else if (input.participantId) participantId = input.participantId;
            else return fail('not_found', 'Choose who to write to.');
          }

          const message: Message = {
            id: uid('msg'),
            from,
            body: input.body,
            sentAt,
            readByPatient: from === 'patient',
            readByPractice: from === 'practice',
            sender,
          };
          if (input.attachmentDocId) message.attachmentDocId = input.attachmentDocId;
          if (thread) {
            const updated: Thread = { ...thread, messages: [...thread.messages, message] };
            thread = updated;
            set((st) => ({ threads: st.threads.map((t) => (t.id === updated.id ? updated : t)) }));
          } else {
            const created: Thread = {
              id: uid('thr'),
              practiceId: input.practiceId ?? MAIN_PRACTICE_ID,
              patientId,
              subject: input.subject?.trim() || 'New message',
              messages: [message],
              startedBy: sender,
              participantId,
            };
            thread = created;
            set((st) => ({ threads: [created, ...st.threads] }));
          }
          emit({ type: 'message.created', from, threadId: thread.id, messageId: message.id });
          return { ok: true, value: { thread, message } };
        },

        markThreadRead: (threadId, side, profileId) => {
          const key = side === 'patient' ? 'readByPatient' : 'readByPractice';
          const thread = get().threads.find((t) => t.id === threadId);
          if (!thread || thread.messages.every((m) => m[key])) return;
          // Only the participant marks it read for the practice (SDD §6.2).
          if (side === 'practice' && (!profileId || !canAccessThread(thread, profileId))) return;
          set((s) => ({
            threads: s.threads.map((t) =>
              t.id === threadId
                ? { ...t, messages: t.messages.map((m) => (m[key] ? m : { ...m, [key]: true })) }
                : t,
            ),
          }));
        },

        shareDocument: (input) => {
          const doc: HealthDocument = {
            id: uid('doc'),
            patientId: input.patientId,
            type: input.type,
            title: input.title,
            date: now().toISOString(),
            sharedBy: 'practice',
            seenByPatient: false,
          };
          if (input.practitionerId) doc.practitionerId = input.practitionerId;
          set((s) => ({ documents: [doc, ...s.documents] }));
          emit({ type: 'document.shared', from: 'practice', documentId: doc.id });
          return doc;
        },

        uploadDocument: (input) => {
          const doc: HealthDocument = {
            id: uid('doc'),
            patientId: input.patientId,
            type: input.type,
            title: input.title,
            date: now().toISOString(),
            sharedBy: 'patient',
            seenByPatient: true,
          };
          set((s) => ({ documents: [doc, ...s.documents] }));
          emit({ type: 'document.shared', from: 'patient', documentId: doc.id });
          return doc;
        },

        markDocumentSeen: (id) => {
          if (get().documents.find((d) => d.id === id)?.seenByPatient !== false) return;
          set((s) => ({
            documents: s.documents.map((d) => (d.id === id ? { ...d, seenByPatient: true } : d)),
          }));
        },

        deleteDocument: (id) => {
          const doc = get().documents.find((d) => d.id === id);
          if (!doc) return fail('not_found', 'This document no longer exists.');
          if (doc.sharedBy !== 'patient') {
            return fail('not_allowed', 'Documents shared by your practice can’t be deleted.');
          }
          set((s) => ({
            documents: s.documents.filter((d) => d.id !== id),
            // Messages keep their text; the attachment link goes with the document.
            threads: s.threads.map((t) =>
              t.messages.some((m) => m.attachmentDocId === id)
                ? {
                    ...t,
                    messages: t.messages.map((m) => {
                      if (m.attachmentDocId !== id) return m;
                      const rest = { ...m };
                      delete rest.attachmentDocId;
                      return rest;
                    }),
                  }
                : t,
            ),
          }));
          return { ok: true, value: doc };
        },

        saveVisitType: (input) => {
          const visitType: VisitType = { ...input, id: input.id ?? uid('vt') };
          set((s) => ({
            visitTypes: s.visitTypes.some((v) => v.id === visitType.id)
              ? s.visitTypes.map((v) => (v.id === visitType.id ? visitType : v))
              : [...s.visitTypes, visitType],
          }));
          return visitType;
        },

        deleteVisitType: (id) => {
          // Visit types with appointments are deactivated, so history stays readable.
          const used = get().appointments.some((a) => a.visitTypeId === id);
          set((s) => ({
            visitTypes: used
              ? s.visitTypes.map((v) => (v.id === id ? { ...v, active: false } : v))
              : s.visitTypes.filter((v) => v.id !== id),
          }));
        },

        updateWeeklyHours: (practitionerId, weekday, ranges) => {
          const sorted = [...ranges].sort((a, b) => a.start.localeCompare(b.start));
          set((s) => {
            const exists = s.weeklyHours.some(
              (w) => w.practitionerId === practitionerId && w.weekday === weekday,
            );
            return {
              weeklyHours: exists
                ? s.weeklyHours.map((w) =>
                    w.practitionerId === practitionerId && w.weekday === weekday
                      ? { ...w, ranges: sorted }
                      : w,
                  )
                : [...s.weeklyHours, { practitionerId, weekday, ranges: sorted }],
            };
          });
        },

        addTimeBlock: (input, options = {}) => {
          const conflicts = findConflicts(get(), {
            practitionerId: input.practitionerId,
            start: input.start,
            end: input.end,
          });
          if (!options.force && conflicts.appointments.length > 0) {
            const n = conflicts.appointments.length;
            return fail(
              'conflict',
              `${n} appointment${n === 1 ? '' : 's'} already booked in this time.`,
            );
          }
          const block: TimeBlock = {
            ...input,
            start: iso(input.start),
            end: iso(input.end),
            id: uid('blk'),
          };
          set((s) => ({ timeBlocks: [...s.timeBlocks, block] }));
          return { ok: true, value: block };
        },

        removeTimeBlock: (id) =>
          set((s) => ({ timeBlocks: s.timeBlocks.filter((b) => b.id !== id) })),

        updateBookingSettings: (practiceId, patch) =>
          set((s) => ({
            bookingSettings: s.bookingSettings.map((b) =>
              b.practiceId === practiceId ? { ...b, ...patch } : b,
            ),
          })),

        updatePractice: (id, patch) => {
          const current = get().practices.find((p) => p.id === id);
          if (!current) return fail('not_found', 'This practice no longer exists.');
          const next: Practice = { ...current, ...patch };
          set((s) => ({ practices: s.practices.map((p) => (p.id === id ? next : p)) }));
          return { ok: true, value: next };
        },

        updatePractitioner: (id, patch) => {
          const current = get().practitioners.find((p) => p.id === id);
          if (!current) return fail('not_found', 'This practitioner no longer exists.');
          const next: Practitioner = { ...current, ...patch };
          set((s) => ({ practitioners: s.practitioners.map((p) => (p.id === id ? next : p)) }));
          return { ok: true, value: next };
        },

        updateInvoice: (id, patch) => {
          const current = get().invoices.find((i) => i.id === id);
          if (!current) return fail('not_found', 'This invoice no longer exists.');
          const next: Invoice = { ...current, ...patch };
          const visit = findAppointment(current.appointmentId);
          const becomesPaid = current.status === 'pending' && next.status === 'paid';
          if (!becomesPaid || !visit) {
            set((s) => ({ invoices: s.invoices.map((i) => (i.id === id ? next : i)) }));
            return { ok: true, value: next };
          }
          const t = now().toISOString();
          const paidVisit: Appointment = {
            ...visit,
            history: [
              ...visit.history,
              { at: t, event: invoicePaidEvent(next.method), by: 'practice' },
            ],
          };
          let shared: HealthDocument | null = null;
          if (!current.documentId) {
            shared = {
              id: uid('doc'),
              patientId: visit.patientId,
              type: 'invoice',
              title: invoiceDocumentTitle(
                get().visitTypes.find((v) => v.id === visit.visitTypeId)?.name,
                visit.start,
              ),
              date: t,
              sharedBy: 'practice',
              practitionerId: visit.practitionerId,
              seenByPatient: false,
            };
            next.documentId = shared.id;
          }
          // One write, so the other tab rehydrates the invoice, history and document together.
          set((s) => ({
            invoices: s.invoices.map((i) => (i.id === id ? next : i)),
            appointments: s.appointments.map((a) => (a.id === visit.id ? paidVisit : a)),
            documents: shared ? [shared, ...s.documents] : s.documents,
          }));
          if (shared) emit({ type: 'document.shared', from: 'practice', documentId: shared.id });
          return { ok: true, value: next };
        },

        resetData: () => {
          set(freshData());
          emit({ type: 'data.reset', from: 'practice' });
        },

        setDemoTime: (minutes) => {
          const clock = minutes === null ? realClock() : demoClockAt(minutes);
          setClock(clock);
          set((s) => {
            const t = now();
            const appointments = syncTodayStatuses(s.appointments, s.invoices, t);
            return {
              demo: { ...s.demo, clock },
              appointments,
              invoices: reconcileTodayInvoices({ ...s, appointments }, t, MAIN_PRACTICE_ID),
            };
          });
        },

        setFailNextRequest: (failNextRequest) =>
          set((s) => ({ demo: { ...s.demo, failNextRequest } })),
      };
    },
    {
      name: STORAGE_KEY,
      version: DB_VERSION,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => pickData(s),
      // Invalid or stale data (seeded on an earlier day) is replaced by a fresh seed,
      // so the demo always starts from today (logged in docs/DECISIONS.md).
      merge: (persisted, current) => {
        // The real date, on purpose: a new day starts over at 08:30 (SDD §10.5).
        if (!isValidData(persisted) || persisted.seededOn !== dayKey(new Date())) {
          return { ...current, ...freshData() };
        }
        const saved = persisted.demo;
        const demo: DemoState = {
          clock: isClock(saved?.clock) ? saved.clock : defaultClock(),
          failNextRequest: saved?.failNextRequest === true,
        };
        setClock(demo.clock);
        return { ...current, ...persisted, demo };
      },
      migrate: (persisted, version) => migrateData(persisted, version),
    },
  ),
);

/** Today's local key, honouring the demo clock. */
export const todayKey = () => dayKey(now());
