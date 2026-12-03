import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet } from 'react-native';

/** How far the fade reaches past the covered area. */
const FADE = 48;

/**
 * A dark gradient across the top of a full-screen slide, so pages and READMEs fade out under the
 * status bar (and any header or chip strip) instead of running behind it.
 */
export function TopFade({ height }: { height: number }) {
  if (height <= 0) return null;
  const total = height + FADE;
  return (
    <LinearGradient
      pointerEvents="none"
      colors={['#000000F0', '#000000C0', '#00000000']}
      locations={[0, height / total, 1]}
      style={[styles.fade, { height: total }]}
    />
  );
}

const styles = StyleSheet.create({
  fade: { position: 'absolute', top: 0, left: 0, right: 0 },
});
