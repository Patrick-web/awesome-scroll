import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/theme';

import { RailIcon, type RailIconName } from './RailButton';

export const ICON = {
  close: { sf: 'xmark', glyph: '✕' },
  back: { sf: 'chevron.left', glyph: '‹' },
  forward: { sf: 'chevron.right', glyph: '›' },
  reload: { sf: 'arrow.clockwise', glyph: '⟳' },
  share: { sf: 'square.and.arrow.up', glyph: '⇪' },
  browser: { sf: 'safari', glyph: '↗' },
  github: { sf: 'chevron.left.forwardslash.chevron.right', glyph: '</>' },
  save: { sf: 'heart', glyph: '♡' },
  saved: { sf: 'heart.fill', glyph: '♥' },
} satisfies Record<string, RailIconName>;

type IconButtonProps = {
  icon: RailIconName;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  color?: string;
  /** Round filled background (used for the close button). */
  filled?: boolean;
  bounce?: unknown;
};

/** A 44pt icon button (Apple's minimum touch target) with an accessibility label. */
export function IconButton({ icon, label, onPress, disabled, color = colors.text, filled, bounce }: IconButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [styles.iconButton, pressed && styles.pressed, disabled && styles.disabled]}
    >
      <View style={filled ? styles.filled : undefined}>
        <RailIcon name={icon} size={filled ? 14 : 21} color={color} bounce={bounce} />
      </View>
    </Pressable>
  );
}

type Props = {
  title: string;
  subtitle?: string;
  onClose: () => void;
  /** Icon buttons on the right. */
  children?: React.ReactNode;
};

/** Header for the README reader and in-app browser: close, title and host, actions. */
export function SheetHeader({ title, subtitle, onClose, children }: Props) {
  return (
    <View style={styles.header}>
      <IconButton icon={ICON.close} label="Close" onPress={onClose} filled />
      <View style={styles.titles}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={styles.subtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <View style={styles.actions}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingLeft: 8,
    paddingRight: 6,
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    backgroundColor: colors.background,
  },
  titles: { flex: 1, minWidth: 0, paddingHorizontal: 4 },
  title: { fontSize: 16, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: 12, color: colors.textMuted, marginTop: 1 },
  actions: { flexDirection: 'row', alignItems: 'center' },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  filled: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.5 },
  disabled: { opacity: 0.3 },
});
