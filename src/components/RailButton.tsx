import { memo, useEffect, useRef } from 'react';
import { Pressable, StyleSheet, Text, View, type ColorValue } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SvgXml } from 'react-native-svg';

import { SOLAR, SOLAR_SIZE } from '@/constants/generated/solarIcons';
import type { IconName } from '@/constants/icons';
import { colors, fonts } from '@/constants/theme';

const XML = Object.fromEntries(
  Object.entries(SOLAR).map(([k, body]) => [
    k,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SOLAR_SIZE} ${SOLAR_SIZE}">${body}</svg>`,
  ]),
) as Record<IconName, string>;

/** A Solar icon (react-native-svg), drawn the same on every platform. */
export const RailIcon = memo(function RailIcon({
  name,
  size = 30,
  color = colors.text,
  bounce,
}: {
  name: IconName;
  size?: number;
  color?: ColorValue;
  /** Pop when this value changes (e.g. saved state). */
  bounce?: unknown;
}) {
  const scale = useSharedValue(1);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (bounce === undefined) return;
    scale.value = withSequence(withTiming(1.25, { duration: 110 }), withSpring(1, { damping: 8, stiffness: 260 }));
  }, [bounce, scale]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Animated.View style={[{ width: size, height: size }, style]}>
      <SvgXml xml={XML[name]} width={size} height={size} color={color} />
    </Animated.View>
  );
});

type Props = {
  icon: IconName;
  label: string;
  onPress: () => void;
  color?: ColorValue;
  bounce?: unknown;
  accessibilityLabel?: string;
};

/** One icon button in a slide's right-hand rail, with a small label under it. */
export function RailButton({ icon, label, onPress, color, bounce, accessibilityLabel }: Props) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <View style={styles.shadow}>
        <RailIcon name={icon} color={color} bounce={bounce} />
      </View>
      <Text style={styles.label} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { alignItems: 'center', gap: 3, minWidth: 52 },
  pressed: { opacity: 0.6, transform: [{ scale: 0.92 }] },
  shadow: { shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 6, shadowOffset: { width: 0, height: 1 } },
  label: {
    fontFamily: fonts.mono,
    fontSize: 12,
    fontWeight: '700',
    color: colors.text,
    textShadowColor: '#000000CC',
    textShadowRadius: 4,
  },
});
