import { Image } from 'expo-image';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import type { SFSymbol } from 'sf-symbols-typescript';

import { colors } from '@/constants/theme';

/** SF Symbol on iOS; a text glyph on Android and web, which have no SF Symbols. */
export type RailIconName = { sf: SFSymbol; glyph: string };

export function RailIcon({ name, size = 30, color = colors.text, bounce }: {
  name: RailIconName;
  size?: number;
  color?: string;
  /** Bounce when this value changes (e.g. saved state), iOS only. */
  bounce?: unknown;
}) {
  if (Platform.OS === 'ios') {
    return (
      <Image
        key={String(bounce)}
        source={`sf:${name.sf}`}
        tintColor={color}
        style={{ width: size, height: size }}
        contentFit="contain"
        sfEffect={bounce === undefined ? undefined : 'bounce'}
      />
    );
  }
  return <Text style={[styles.glyph, { fontSize: size * 0.9, lineHeight: size, color }]}>{name.glyph}</Text>;
}

type Props = {
  icon: RailIconName;
  label: string;
  onPress: () => void;
  color?: string;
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
  glyph: { textAlign: 'center', fontWeight: '700', textShadowColor: '#000000AA', textShadowRadius: 6 },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.text,
    textShadowColor: '#000000CC',
    textShadowRadius: 4,
  },
});
