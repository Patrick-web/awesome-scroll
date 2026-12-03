import { useCallback, useState } from 'react';
import { FlatList, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LinkPreviewCard } from '@/components/LinkPreviewCard';
import { RailIcon } from '@/components/RailButton';
import { ICON } from '@/constants/icons';
import { colors, fonts } from '@/constants/theme';
import { nextVeil, VEIL_LABELS } from '@/constants/veil';
import { useTabBarInset } from '@/hooks/useTabBarInset';
import { clearCache } from '@/lib/storage';
import { haptic } from '@/lib/haptics';
import { clearSeen, getSeen, setSwipeTick, setVeil, useStore } from '@/lib/store';
import type { FeedItem } from '@/lib/types';

/** The web build draws its tab bar across the top. */
const WEB_TAB_BAR = 72;

/** Saved links as link-preview cards, newest first, plus history, cache and loading-effect controls. */
export default function SavedScreen() {
  const insets = useSafeAreaInsets();
  const tabBar = useTabBarInset();
  const { saved, veil, swipeTick } = useStore();
  const [notice, setNotice] = useState('');

  const flash = (text: string) => {
    setNotice(text);
    setTimeout(() => setNotice(''), 2500);
  };

  const renderItem = useCallback(({ item }: { item: FeedItem }) => <LinkPreviewCard item={item} />, []);

  const header = (
    <View style={styles.header}>
      <View style={styles.titleRow}>
        <Text style={styles.title}>Saved</Text>
        <Text style={styles.count}>{saved.length}</Text>
      </View>
      <View style={styles.actions}>
        <Pill
          label="Reset seen"
          onPress={() => {
            const count = getSeen().size;
            clearSeen();
            flash(`Forgot ${count} seen items. They can show up again.`);
          }}
        />
        <Pill
          label="Clear cache"
          onPress={() => void clearCache().then(() => flash('Cached lists cleared. They reload on next open.'))}
        />
        {Platform.OS !== 'web' ? (
          <>
            <Pill
              label={`Effect: ${VEIL_LABELS[veil]}`}
              onPress={() => {
                haptic('select');
                setVeil(nextVeil(veil));
              }}
              active
            />
            <Pill
              label={`Swipe haptics: ${swipeTick ? 'On' : 'Off'}`}
              onPress={() => {
                setSwipeTick(!swipeTick);
                if (!swipeTick) haptic('tick');
              }}
              active={swipeTick}
            />
          </>
        ) : null}
      </View>
      {notice ? <Text style={styles.notice}>{notice}</Text> : null}
    </View>
  );

  return (
    <View style={[styles.root, { paddingTop: Platform.OS === 'web' ? WEB_TAB_BAR : insets.top }]}>
      <FlatList
        data={saved}
        keyExtractor={(i) => i.id}
        renderItem={renderItem}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <View style={styles.empty}>
            <RailIcon name={ICON.save} size={48} color={colors.textFaint} />
            <Text style={styles.emptyText}>Double-tap a card or press Save to keep it here.</Text>
          </View>
        }
        ItemSeparatorComponent={Gap}
        contentContainerStyle={[styles.content, { paddingBottom: Math.max(tabBar, insets.bottom) + 16 }]}
        initialNumToRender={4}
        windowSize={5}
      />
    </View>
  );
}

function Gap() {
  return <View style={styles.gap} />;
}

function Pill({ label, onPress, active }: { label: string; onPress: () => void; active?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.pill, active && styles.pillActive, pressed && styles.pressed]}
    >
      <Text style={[styles.pillText, active && styles.pillTextActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 16 },
  header: { paddingTop: 8, paddingBottom: 16, gap: 12 },
  titleRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  title: { fontFamily: fonts.mono, fontSize: 34, fontWeight: '800', color: colors.text },
  count: { fontFamily: fonts.mono, fontSize: 17, color: colors.textFaint },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: {
    minHeight: 36,
    paddingHorizontal: 14,
    justifyContent: 'center',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pillActive: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  pillText: { fontFamily: fonts.mono, fontSize: 14, fontWeight: '600', color: colors.text },
  pillTextActive: { color: colors.text },
  pressed: { opacity: 0.6 },
  notice: { fontFamily: fonts.sans, fontSize: 13, color: colors.textMuted },
  gap: { height: 16 },
  empty: { alignItems: 'center', paddingTop: 96, gap: 12, paddingHorizontal: 32 },
  emptyText: { fontFamily: fonts.sans, fontSize: 16, color: colors.textMuted, textAlign: 'center' },
});
