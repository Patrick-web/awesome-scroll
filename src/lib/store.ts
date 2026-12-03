import { useSyncExternalStore } from 'react';

import { VEIL_STYLES, type VeilStyle } from '@/constants/veil';

import { getJSON, setJSON } from './storage';
import type { AwesomeList, FeedItem } from './types';

/**
 * Saved items, seen history and recently pasted lists, kept in memory for synchronous reads and
 * persisted to device storage. Shared across tabs via useSyncExternalStore.
 */
type State = {
  ready: boolean;
  saved: FeedItem[];
  seen: Set<string>;
  /** Lists opened from a pasted or shared link that aren't in the index, newest first. */
  pasted: AwesomeList[];
  /** Followed lists ("channels"), newest first. Their entries make up the Following feed. */
  followed: AwesomeList[];
  /** Which loading animation slides show. */
  veil: VeilStyle;
  /** A light tick each time a swipe lands on a new slide. */
  swipeTick: boolean;
  /** Tab the app opens on. */
  startTab: StartTab;
  /** Darken websites that have no dark theme (Android WebView only). */
  forceDark: boolean;
  /** Where links open: the in-app browser, or the system's default browser. */
  linksIn: LinksIn;
};

export const START_TABS = ['index', 'following', 'topics', 'saved'] as const;
export type StartTab = (typeof START_TABS)[number];
export const START_TAB_LABELS: Record<StartTab, string> = {
  index: 'Explore',
  following: 'Following',
  topics: 'Topics',
  saved: 'Saved',
};
export const LINKS_IN = ['app', 'system'] as const;
export type LinksIn = (typeof LINKS_IN)[number];
export const LINKS_IN_LABELS: Record<LinksIn, string> = { app: 'In-app browser', system: 'System browser' };

/** Cap the seen history so storage stays small. Oldest ids are dropped first. */
const MAX_SEEN = 10_000;
const MAX_PASTED = 10;

let state: State = {
  ready: false,
  saved: [],
  seen: new Set(),
  pasted: [],
  followed: [],
  veil: 'scanlines',
  swipeTick: true,
  startTab: 'index',
  forceDark: false,
  linksIn: 'app',
};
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
    const [saved, seen, pasted, followed, veil, swipeTick, startTab, forceDark, linksIn] = await Promise.all([
      getJSON<FeedItem[]>('saved'),
      getJSON<string[]>('seen'),
      getJSON<AwesomeList[]>('pasted'),
      getJSON<AwesomeList[]>('followed'),
      getJSON<VeilStyle>('veil'),
      getJSON<boolean>('swipeTick'),
      getJSON<StartTab>('startTab'),
      getJSON<boolean>('forceDark'),
      getJSON<LinksIn>('linksIn'),
    ]);
    seenOrder = seen ?? [];
    emit({
      ready: true,
      saved: saved ?? [],
      seen: new Set(seenOrder),
      pasted: pasted ?? [],
      followed: followed ?? [],
      veil: veil && VEIL_STYLES.includes(veil) ? veil : 'scanlines',
      swipeTick: swipeTick ?? true,
      startTab: startTab && START_TABS.includes(startTab) ? startTab : 'index',
      forceDark: forceDark ?? false,
      linksIn: linksIn && LINKS_IN.includes(linksIn) ? linksIn : 'app',
    });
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

/** Remember a list opened from a pasted link, so Topics can offer it again. */
export async function rememberPasted(list: AwesomeList) {
  await hydrate();
  if (state.pasted[0]?.key === list.key) return;
  const pasted = [list, ...state.pasted.filter((l) => l.key !== list.key)].slice(0, MAX_PASTED);
  emit({ pasted });
  void setJSON('pasted', pasted);
}

export function forgetPasted(key: string) {
  const pasted = state.pasted.filter((l) => l.key !== key);
  emit({ pasted });
  void setJSON('pasted', pasted);
}

export function isFollowed(key: string): boolean {
  return state.followed.some((l) => l.key === key);
}

/** Follow or unfollow a list. Returns whether it's followed afterwards. */
export function toggleFollow(list: AwesomeList): boolean {
  const nowFollowed = !isFollowed(list.key);
  const followed = nowFollowed ? [list, ...state.followed] : state.followed.filter((l) => l.key !== list.key);
  emit({ followed });
  void setJSON('followed', followed);
  return nowFollowed;
}

export function setVeil(veil: VeilStyle) {
  emit({ veil });
  void setJSON('veil', veil);
}

export function setSwipeTick(swipeTick: boolean) {
  emit({ swipeTick });
  void setJSON('swipeTick', swipeTick);
}

export function setStartTab(startTab: StartTab) {
  emit({ startTab });
  void setJSON('startTab', startTab);
}

export function setForceDark(forceDark: boolean) {
  emit({ forceDark });
  void setJSON('forceDark', forceDark);
}

export function setLinksIn(linksIn: LinksIn) {
  emit({ linksIn });
  void setJSON('linksIn', linksIn);
}

/** The start-tab setting, read once on launch. */
export function getStartTab(): StartTab {
  return state.startTab;
}

/** Current link setting, for event handlers. */
export function getLinksIn(): LinksIn {
  return state.linksIn;
}

/** Current swipe-tick setting, for event handlers. */
export function getSwipeTick(): boolean {
  return state.swipeTick;
}

export function useStore(): State {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => state,
  );
}
