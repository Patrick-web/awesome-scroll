import { useSyncExternalStore } from 'react';

let hidden = false;
const listeners = new Set<() => void>();

/** Hide or show the tab bar (e.g. while the Topics search field is focused). */
export function setTabBarHidden(next: boolean) {
  if (hidden === next) return;
  hidden = next;
  listeners.forEach((l) => l());
}

export function useTabBarHidden(): boolean {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => hidden,
    () => hidden,
  );
}
