/**
 * Salvia data model (SDD §10.4). Shared by Salvia Pro and the patient app.
 * Dates are ISO strings (instants); weekly hours are local "HH:mm".
 * Additions beyond the SDD are marked "(added)" and logged in docs/DECISIONS.md.
 */

export type ID = string;

export type MotiveColor = 'sage' | 'apricot' | 'lavender' | 'sky' | 'sand' | 'rose';

export interface Practice {
  id: ID;
  name: string;
  address: string;
  postcode: string;
  city: string;
  phone: string;
  paymentMethods: string[];
  openingNote?: string;
  /** (added) Short area label for search results, e.g. "Paris 10e". */
  area: string;
}

export type Sector = 'Sector 1' | 'Sector 2' | 'Not contracted';

export interface Practitioner {
  id: ID;
  practiceId: ID;
  firstName: string;
  lastName: string;
  title: 'Dr.' | '';
  specialty: string;
  languages: string[];
  sector: Sector;
  acceptsNewPatients: boolean;
  teleconsultation: boolean;
  bio: string;
  avatarColor: MotiveColor;
}

export type VisitMode = 'in_person' | 'video';

export interface VisitType {
  id: ID;
  practitionerId: ID;
  name: string;
  durationMin: number;
  priceEur: number;
  mode: VisitMode | 'both';
  newPatientsAllowed: boolean;
  existingPatientsOnly: boolean;
  color: MotiveColor;
  active: boolean;
}

/** ISO weekday: 1 = Monday … 7 = Sunday. */
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface TimeRange {
  /** "08:30" */
  start: string;
  /** "12:30" */
  end: string;
}

export interface WeeklyHours {
  practitionerId: ID;
  weekday: Weekday;
  ranges: TimeRange[];
}

export interface TimeBlock {
  id: ID;
  practitionerId: ID;
  start: string;
  end: string;
  reason: string;
}

export interface BookingSettings {
  practiceId: ID;
  onlineBookingEnabled: boolean;
  bookingWindowDays: number;
  minNoticeHours: number;
  remindersSms: boolean;
  remindersEmail: boolean;
}

export interface Patient {
  id: ID;
  firstName: string;
  lastName: string;
  /** "1992-04-18" */
  birthDate: string;
  sex: 'F' | 'M' | 'X';
  phone?: string;
  email?: string;
  carteVitale: boolean;
  notes?: string;
  tags: string[];
  /** (added) Practices that hold a file for this patient (B2B Patients list). */
  practiceIds: ID[];
  /** (added) Postal address, one line: "18 rue Bichat, 75010 Paris". */
  address?: string;
  /**
   * (added) A relative managed from someone's patient-app account: who holds the account
   * and how they are related. Phone, email and address come from the holder when the
   * relative has none of their own.
   */
  accountLink?: AccountLink;
  /**
   * (added) Created from the patient app (a relative added by the account holder): when,
   * and the Salvia Pro profiles that have opened the file since ("New" badge until then).
   */
  fromApp?: { at: string; seenBy: ID[] };
}

export type Relation = 'Spouse' | 'Child' | 'Parent' | 'Other';

/** (added) The link from a relative's file to the account holder (SDD §6.3). */
export interface AccountLink {
  holderId: ID;
  relation: Relation;
}

export interface Account {
  id: ID;
  holderPatientId: ID;
  relatives: { patientId: ID; relation: Relation }[];
}

export type AppointmentStatus =
  | 'booked'
  | 'arrived'
  | 'in_consultation'
  | 'done'
  | 'no_show'
  | 'cancelled_patient'
  | 'cancelled_practice';

export type Side = 'patient' | 'practice';

export type AppointmentSource = 'online' | 'phone' | 'walk_in';

export interface AppointmentHistoryEntry {
  at: string;
  event: string;
  by: Side;
  /** (added) Set by the demo clock (seed or a time jump), not by someone at the practice. */
  auto?: boolean;
}

export interface Appointment {
  id: ID;
  practitionerId: ID;
  patientId: ID;
  visitTypeId: ID;
  start: string;
  end: string;
  mode: VisitMode;
  status: AppointmentStatus;
  source: AppointmentSource;
  patientMessage?: string;
  internalNote?: string;
  arrivedAt?: string;
  createdAt: string;
  history: AppointmentHistoryEntry[];
  /**
   * (added) False while a visit the practice booked for the patient hasn't been opened
   * in the patient app ("New" badge). Absent: nothing new to show.
   */
  seenByPatient?: boolean;
}

/** (added) Who wrote a message: a practitioner, the front desk, or the patient. */
export type SenderKind = 'practitioner' | 'front_desk' | 'patient';

/** (added) A message's author, stored with the message so it reads the same later. */
export interface MessageSender {
  kind: SenderKind;
  /** Practitioner id, patient id, or "front_desk" for the front desk. */
  id?: ID;
  /** "Dr. Thomas Nguyen", "Nadia", "Léa Martin". */
  name: string;
  /** "Dermatologist", "Front desk", "Patient". */
  role: string;
}

export interface Message {
  id: ID;
  from: Side;
  body: string;
  sentAt: string;
  readByPatient: boolean;
  readByPractice: boolean;
  attachmentDocId?: ID;
  /** (added) Who wrote it (name and role). */
  sender: MessageSender;
}

/**
 * (added) The practice-side person a conversation belongs to: a practitioner id, or
 * "front_desk". In Salvia Pro, each profile sees only the conversations it is the
 * participant of (SDD §6.2, confidentiality).
 */
export type ParticipantId = ID;

/**
 * One conversation: one topic, between one patient and exactly one person at the
 * practice (`participantId`). A message about another topic, or for someone else at
 * the practice, starts a new conversation (logged in docs/DECISIONS.md).
 */
export interface Thread {
  id: ID;
  practiceId: ID;
  patientId: ID;
  subject: string;
  messages: Message[];
  /** (added) The only practice-side participant: who the patient writes to, and who answers. */
  participantId: ParticipantId;
  /** (added) Who started it: a practitioner, the front desk, or the patient. */
  startedBy: MessageSender;
  /** (added) The visit it is about, for the practice's notices when a visit is moved or cancelled. */
  appointmentId?: ID;
}

export type DocumentType = 'prescription' | 'lab_result' | 'report' | 'invoice' | 'other';

/** SDD "Document" — renamed to avoid clashing with the DOM's global Document type. */
export interface HealthDocument {
  id: ID;
  patientId: ID;
  type: DocumentType;
  title: string;
  date: string;
  sharedBy: Side;
  practitionerId?: ID;
  seenByPatient: boolean;
}

export type PaymentMethod = 'Card' | 'Cash' | 'Carte Vitale' | 'Transfer';
export type InvoiceStatus = 'paid' | 'pending' | 'reimbursed';

export interface Invoice {
  id: ID;
  appointmentId: ID;
  amountEur: number;
  method: PaymentMethod;
  status: InvoiceStatus;
  /** (added) The "Invoice" document shared with the patient when it was paid. */
  documentId?: ID;
}

/** The whole mock database, persisted in localStorage. */
export interface DbData {
  version: number;
  /** (added) Local day the seed was generated for ("2026-12-09"). */
  seededOn: string;
  practices: Practice[];
  practitioners: Practitioner[];
  visitTypes: VisitType[];
  weeklyHours: WeeklyHours[];
  timeBlocks: TimeBlock[];
  bookingSettings: BookingSettings[];
  patients: Patient[];
  account: Account;
  appointments: Appointment[];
  threads: Thread[];
  documents: HealthDocument[];
  invoices: Invoice[];
}

/**
 * (added) Demo clock (SDD §10.5). `demo`: the time of day `minutes` (after midnight) on
 * the real date at the real moment `setAt` (epoch ms), then running in real time.
 * `real`: the device clock.
 */
export type DemoClock = { mode: 'demo'; minutes: number; setAt: number } | { mode: 'real' };

/** Demo controls state (SDD §10.5). */
export interface DemoState {
  clock: DemoClock;
  /** The next mockRequest() rejects with a network error, then this resets. */
  failNextRequest: boolean;
}

/** Result of an action that can be refused (conflict, invalid transition…). */
export type Result<T, R extends string = string> =
  { ok: true; value: T } | { ok: false; reason: R; message: string };
