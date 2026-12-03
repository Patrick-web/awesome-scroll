import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/** What happened, rather than how it should feel; each kind maps to a native effect per platform. */
export type HapticKind =
  /** A swipe landed on a new slide. */
  | 'tick'
  /** Something turned on: saved, followed. */
  | 'on'
  /** Something turned off: unsaved, unfollowed, removed. */
  | 'off'
  /** A gesture finished with a result: double-tap save, a pasted link opened. */
  | 'success'
  /** A gesture found nothing to act on: no repo link on the clipboard. */
  | 'error'
  /** A long press opened a menu or dialog. */
  | 'longPress'
  /** A choice in a set: category chip, setting pill. */
  | 'select'
  /** A one-off action with a surprise: the random list button. */
  | 'pop';

const ANDROID: Record<HapticKind, Haptics.AndroidHaptics> = {
  tick: Haptics.AndroidHaptics.Segment_Tick,
  on: Haptics.AndroidHaptics.Toggle_On,
  off: Haptics.AndroidHaptics.Toggle_Off,
  success: Haptics.AndroidHaptics.Confirm,
  error: Haptics.AndroidHaptics.Reject,
  longPress: Haptics.AndroidHaptics.Long_Press,
  select: Haptics.AndroidHaptics.Clock_Tick,
  pop: Haptics.AndroidHaptics.Context_Click,
};

function ios(kind: HapticKind): Promise<void> {
  switch (kind) {
    case 'tick':
    case 'select':
      return Haptics.selectionAsync();
    case 'on':
    case 'longPress':
      return Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    case 'off':
      return Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
    case 'pop':
      return Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid);
    case 'success':
      return Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    case 'error':
      return Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  }
}

/**
 * Play the haptic for `kind`. Android uses the system's own haptic constants (crisper than the
 * vibrator, no permission, follows the phone's touch-feedback setting). No-op on web.
 */
export function haptic(kind: HapticKind) {
  if (Platform.OS === 'web') return;
  const run = Platform.OS === 'android' ? Haptics.performAndroidHapticsAsync(ANDROID[kind]) : ios(kind);
  void run.catch(() => {});
}

/** `on` or `off`, for a toggle that just changed to `now`. */
export function toggleHaptic(now: boolean) {
  haptic(now ? 'on' : 'off');
}
