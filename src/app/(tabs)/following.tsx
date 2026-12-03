import { router, useIsFocused } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Feed } from '@/components/Feed';
import { ChannelChip } from '@/components/ChannelChip';
import { colors } from '@/constants/theme';
import { useFeed, type FeedSource } from '@/hooks/useFeed';
import { useTabBarInset } from '@/hooks/useTabBarInset';
import { useStore } from '@/lib/store';

const STRIP_HEIGHT = 88;

/**
 * Entries from the lists you follow, mixed, unseen first. A strip of the
 * followed channels sits on top: tap one to open its feed, long-press to
 * unfollow.
 */
export default function FollowingScreen() {
  const insets = useSafeAreaInsets();
  const tabBar = useTabBarInset();
  const focused = useIsFocused();
  const { ready, followed } = useStore();

  // Follow changes made while scrolling this feed apply on the next visit, so
  // the feed doesn't restart under your thumb.
  const [lists, setLists] = useState(followed);
  if (lists !== followed && (!focused || lists.length === 0)) setLists(followed);

  const source = useMemo<FeedSource | undefined>(
    () => (ready && lists.length ? { kind: 'following', lists } : undefined),
    [ready, lists],
  );
  const feed = useFeed(source);
  const insetBottom = tabBar + 8;

  const empty = ready && followed.length === 0;

  return (
    <View style={styles.root}>
      <Feed
        items={empty ? [] : feed.items}
        loading={!ready || (!empty && feed.loading)}
        error={empty ? 'Follow lists to fill this feed. Tap + on a channel, or Follow on a topic.' : feed.error}
        onRetry={empty ? () => router.navigate('/topics') : feed.refresh}
        retryLabel={empty ? 'Browse topics' : 'Try again'}
        insetTop={insets.top + (followed.length ? STRIP_HEIGHT : 0)}
        insetBottom={insetBottom}
      />
      {followed.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={[styles.strip, { top: insets.top }]}
          contentContainerStyle={styles.stripContent}
        >
          {followed.map((list) => (
            <ChannelChip key={list.key} list={list} kind="followed" overMedia />
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  strip: { position: 'absolute', left: 0, right: 0, height: STRIP_HEIGHT },
  stripContent: { paddingHorizontal: 12, gap: 14, alignItems: 'center' },
});
