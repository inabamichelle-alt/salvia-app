/**
 * Cross-tab sync (SDD §10.5).
 * 1. `storage` event: another tab wrote "salvia-db-v1" → rehydrate this tab's store.
 * 2. BroadcastChannel('salvia'): typed events → toasts and aria-live announcements
 *    on the other side. The sender writes localStorage before posting, so the
 *    receiver rehydrates first and every listener sees the new data.
 */
import { useEffect, useRef } from 'react';
import { announce } from '@/shared/hooks/useLiveRegion';
import { useToast, type ToastInput } from '@/shared/ui/toastContext';
import {
  dispatchLocal,
  getChannel,
  onSyncEvent,
  type ReceivedEvent,
  type SyncEvent,
} from './events';
import { STORAGE_KEY, useDb, type DbState } from './store';
import type { Side } from './types';

let started = false;

/** Start listening once per tab. Safe to call many times. */
export function startSync() {
  if (started || typeof window === 'undefined') return;
  started = true;

  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY || e.key === null) void useDb.persist.rehydrate();
  });

  getChannel()?.addEventListener('message', (e: MessageEvent<SyncEvent>) => {
    void Promise.resolve(useDb.persist.rehydrate()).then(() =>
      dispatchLocal({ ...e.data, remote: true }),
    );
  });
}

export { emit, onSyncEvent, type ReceivedEvent, type SyncEvent } from './events';

/** Subscribe to sync events (local and remote) for the lifetime of a component. */
export function useSyncEvents(handler: (event: ReceivedEvent) => void) {
  const ref = useRef(handler);
  useEffect(() => {
    ref.current = handler;
  });
  useEffect(() => {
    startSync();
    return onSyncEvent((event) => ref.current(event));
  }, []);
}

/**
 * Turns an event into a toast, or a quiet announcement, or nothing.
 * Each app supplies its own wording from its copy.ts.
 */
export type SyncDescriber = (
  event: ReceivedEvent,
  db: DbState,
) => (ToastInput & { quiet?: boolean }) | null;

/**
 * Show what the *other* side did: events sent by `side` itself are ignored,
 * wherever they came from. Toasts sit in a polite live region already, so
 * only `quiet` notices go through announce().
 */
export function useSyncNotifications(side: Side, describe: SyncDescriber) {
  const { show } = useToast();
  useSyncEvents((event) => {
    if (event.from === side) return;
    const notice = describe(event, useDb.getState());
    if (!notice) return;
    if (notice.quiet) {
      announce(notice.description ? `${notice.title}. ${notice.description}` : notice.title);
      return;
    }
    show({
      title: notice.title,
      description: notice.description,
      tone: notice.tone,
      action: notice.action,
    });
  });
}
