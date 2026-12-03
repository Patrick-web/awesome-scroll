import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { Platform, Pressable, StyleSheet, Text, View, type ColorValue } from 'react-native';

import type { IconName } from '@/constants/icons';
import { colors, fonts } from '@/constants/theme';

/**
 * An icon: SF Symbol on iOS (through expo-image, which can bounce it), Material
 * Symbol on Android and web (expo-symbols).
 */
export function RailIcon({
  name,
  size = 30,
  color = colors.text,
  bounce,
}: {
  name: IconName;
  size?: number;
  color?: ColorValue;
  /** Bounce when this value changes (e.g. saved state), iOS only. */
  bounce?: unknown;
}) {
  if (Platform.OS === 'ios') {
    return (
      <Image
        key={String(bounce)}
        source={`sf:${name.ios}`}
        // iOS colours are always hex strings (Material You is Android only).
        tintColor={color as string}
        style={{ width: size, height: size }}
        contentFit="contain"
        sfEffect={bounce === undefined ? undefined : 'bounce'}
      />
    );
  }
  return (
    <SymbolView name={{ ios: name.ios, android: name.material, web: name.material }} tintColor={color} size={size} />
  );
}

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
