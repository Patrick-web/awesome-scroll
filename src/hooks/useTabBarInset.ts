import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Height of the iOS floating native tab bar. */
const IOS_TAB_BAR = 49;
/** Largest bottom inset a device has without a tab bar (home indicator). */
const MAX_DEVICE_INSET = 40;

/**
 * Space to leave at the bottom of a tab screen so content clears the tab bar.
 * On iOS the native tabs float over the content. Their height is usually
 * already part of the bottom safe-area inset, but not always (e.g. on the
 * first frame), so it's added only when the inset doesn't already cover it.
 * Android's tab bar sits below the content.
 */
export function useTabBarInset(): number {
  const { bottom } = useSafeAreaInsets();
  if (Platform.OS !== 'ios') return 0;
  return bottom > MAX_DEVICE_INSET ? bottom : bottom + IOS_TAB_BAR;
}
