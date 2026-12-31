/**
 * Typed sync events (SDD §10.5). Emitted by store actions; delivered to
 * listeners in this tab and, through BroadcastChannel('salvia'), in every other tab.
 */
import type { ID, Side } from './types';

export type AppointmentChange = 'status' | 'rescheduled' | 'cancelled' | 'details';

export type SyncEvent =
  | { type: 'appointment.created'; from: Side; appointmentId: ID }
  | { type: 'appointment.updated'; from: Side; appointmentId: ID; change: AppointmentChange }
  | { type: 'message.created'; from: Side; threadId: ID; messageId: ID }
  | { type: 'document.shared'; from: Side; documentId: ID }
  | { type: 'call.started'; from: Side; appointmentId: ID }
  /** (added) The practice ended the video call. */
  | { type: 'call.ended'; from: Side; appointmentId: ID }
  /** (added) The patient app added a relative: a new patient record at the practice. */
  | { type: 'patient.created'; from: Side; patientId: ID }
  /** (added) All data was reset from the demo controls. */
  | { type: 'data.reset'; from: Side };

export type SyncEventType = SyncEvent['type'];

/** Envelope on the wire: `remote` is true when the event came from another tab. */
export type ReceivedEvent = SyncEvent & { remote: boolean };

type Listener = (event: ReceivedEvent) => void;

export const CHANNEL_NAME = 'salvia';
const listeners = new Set<Listener>();
let channel: BroadcastChannel | null = null;

function getChannel(): BroadcastChannel | null {
  if (channel || typeof BroadcastChannel === 'undefined') return channel;
  channel = new BroadcastChannel(CHANNEL_NAME);
  return channel;
}

/** Deliver an event to local listeners (sync.ts also feeds remote events in here). */
export function dispatchLocal(event: ReceivedEvent) {
  listeners.forEach((l) => l(event));
}

/** Called by store actions after the state (and localStorage) has been written. */
export function emit(event: SyncEvent) {
  getChannel()?.postMessage(event);
  dispatchLocal({ ...event, remote: false });
}

export function onSyncEvent(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export { getChannel };
