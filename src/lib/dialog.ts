import { useSyncExternalStore } from 'react';

/** A confirm (with `confirmLabel` and `onConfirm`) or a plain notice (just an OK button). */
export type DialogOptions = {
  title: string;
  message?: string;
  /** Label of the action button. Without `onConfirm` the dialog is a notice with this as its only button. */
  confirmLabel?: string;
  /** Shown in red on iOS, for actions that remove something. */
  destructive?: boolean;
  onConfirm?: () => void;
};

export type Dialog = DialogOptions & { id: number };

let current: Dialog | null = null;
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

/**
 * Show a native dialog (Expo UI: Material 3 AlertDialog on Android, SwiftUI alert on iOS) from
 * anywhere. Rendered by `DialogHost` in the root layout. Replaces any dialog already showing.
 */
export function showDialog(options: DialogOptions) {
  current = { ...options, id: nextId++ };
  emit();
}

/** Close the dialog `id` (ignores stale ids, so a late dismiss can't close a newer dialog). */
export function closeDialog(id: number) {
  if (current?.id !== id) return;
  current = null;
  emit();
}

export function useDialog(): Dialog | null {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
    () => current,
  );
}
