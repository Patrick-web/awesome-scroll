import { useSyncExternalStore } from 'react';

import { getJSON, setJSON } from './storage';
import type { FeedItem } from './types';

/**
 * Saved items and seen history, kept in memory for synchronous reads and
 * persisted to device storage. Shared across tabs via useSyncExternalStore.
 */
type State = {
  ready: boolean;
  saved: FeedItem[];
  seen: Set<string>;
};

/** Cap the seen history so storage stays small. Oldest ids are dropped first. */
const MAX_SEEN = 10_000;

let state: State = { ready: false, saved: [], seen: new Set() };
const listeners = new Set<() => void>();
let seenOrder: string[] = [];
let persistSeenTimer: ReturnType<typeof setTimeout> | undefined;

function emit(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

let hydrating: Promise<void> | undefined;

/** Load saved items and seen history from storage. Safe to call repeatedly. */
export function hydrate(): Promise<void> {
  hydrating ??= (async () => {
    const [saved, seen] = await Promise.all([
      getJSON<FeedItem[]>('saved'),
      getJSON<string[]>('seen'),
    ]);
    seenOrder = seen ?? [];
    emit({ ready: true, saved: saved ?? [], seen: new Set(seenOrder) });
  })();
  return hydrating;
}

export function isSaved(id: string): boolean {
  return state.saved.some((i) => i.id === id);
}

export function toggleSaved(item: FeedItem): boolean {
  const nowSaved = !isSaved(item.id);
  const saved = nowSaved ? [item, ...state.saved] : state.saved.filter((i) => i.id !== item.id);
  emit({ saved });
  void setJSON('saved', saved);
  return nowSaved;
}

export function removeSaved(id: string) {
  const saved = state.saved.filter((i) => i.id !== id);
  emit({ saved });
  void setJSON('saved', saved);
}

/**
 * Record that an item was shown. Doesn't notify subscribers: feeds read the
 * seen set when they build the next batch, and re-rendering every card on each
 * scroll would be wasteful. Writes to storage are batched.
 */
export function markSeen(id: string) {
  if (state.seen.has(id)) return;
  state.seen.add(id);
  seenOrder.push(id);
  if (seenOrder.length > MAX_SEEN) {
    for (const old of seenOrder.splice(0, seenOrder.length - MAX_SEEN)) state.seen.delete(old);
  }
  clearTimeout(persistSeenTimer);
  persistSeenTimer = setTimeout(() => void setJSON('seen', seenOrder), 1500);
}

export function getSeen(): ReadonlySet<string> {
  return state.seen;
}

export function clearSeen() {
  seenOrder = [];
  emit({ seen: new Set() });
  void setJSON('seen', []);
}

export function useStore(): State {
  return useSyncExternalStore(subscribe, () => state, () => state);
}
