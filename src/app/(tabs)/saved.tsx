import { router } from 'expo-router';
import { useCallback } from 'react';
import { FlatList, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LinkPreviewCard } from '@/components/LinkPreviewCard';
import { RailIcon } from '@/components/RailButton';
import { ICON } from '@/constants/icons';
import { colors, fonts } from '@/constants/theme';
import { useTabBarInset } from '@/hooks/useTabBarInset';
import { useStore } from '@/lib/store';
import type { FeedItem } from '@/lib/types';

/** The web build draws its tab bar across the top. */
const WEB_TAB_BAR = 72;

/** Saved links as link-preview cards, newest first. The gear opens Settings. */
export default function SavedScreen() {
  const insets = useSafeAreaInsets();
  const tabBar = useTabBarInset();
  const { saved } = useStore();

  const renderItem = useCallback(({ item }: { item: FeedItem }) => <LinkPreviewCard item={item} />, []);

  const header = (
    <View style={styles.header}>
      <View style={styles.titleRow}>
        <Text style={styles.title}>Saved</Text>
        <Pressable
          onPress={() => router.push('/settings')}
          style={({ pressed }) => [styles.roundButton, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel="Settings"
        >
          <RailIcon name={ICON.settings} size={22} color={colors.text} />
        </Pressable>
      </View>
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

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 16 },
  header: { paddingTop: 8, paddingBottom: 16 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontFamily: fonts.mono, fontSize: 34, fontWeight: '800', color: colors.text, letterSpacing: -0.5 },
  roundButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.6 },
  gap: { height: 16 },
  empty: { alignItems: 'center', paddingTop: 96, gap: 12, paddingHorizontal: 32 },
  emptyText: { fontFamily: fonts.sans, fontSize: 16, color: colors.textMuted, textAlign: 'center' },
});
