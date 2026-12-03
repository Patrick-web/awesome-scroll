import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Feed } from '@/components/Feed';
import { IconButton } from '@/components/SheetHeader';
import { ICON } from '@/constants/icons';
import { colors, fonts } from '@/constants/theme';
import { useFeed, type FeedSource } from '@/hooks/useFeed';
import { PASTED_CATEGORY, useList } from '@/hooks/useIndex';
import { rememberPasted } from '@/lib/store';

const HEADER_HEIGHT = 52;

/**
 * Feed of a single awesome list, shuffled with unseen items first. Works for
 * any repo, not just lists in the index (e.g. one opened from a pasted link).
 */
export default function TopicScreen() {
  const { owner, repo } = useLocalSearchParams<{ owner: string; repo: string }>();
  const insets = useSafeAreaInsets();
  const { list } = useList(owner, repo);
  const source = useMemo<FeedSource | undefined>(() => (list ? { kind: 'topic', list } : undefined), [list]);
  const feed = useFeed(source);

  // Remember lists from outside the index once they turn out to have entries.
  const loaded = feed.items.length > 0;
  useEffect(() => {
    if (loaded && list?.category === PASTED_CATEGORY) void rememberPasted(list);
  }, [loaded, list]);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/topics'));

  return (
    <View style={styles.root}>
      <Feed
        items={feed.items}
        loading={feed.loading || !list}
        error={feed.error}
        onRetry={feed.refresh}
        insetTop={insets.top + HEADER_HEIGHT}
        insetBottom={insets.bottom}
        channelKey={list?.key}
      />
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <View style={styles.headerRow}>
          <Text style={styles.title} numberOfLines={1}>
            {list?.title ?? `${owner}/${repo}`}
          </Text>
          <IconButton icon={ICON.back} label="Back" onPress={back} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  headerRow: { height: HEADER_HEIGHT, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center' },
  // Centred on the screen, clear of the back button on either side.
  title: {
    position: 'absolute',
    left: 60,
    right: 60,
    textAlign: 'center',
    fontFamily: fonts.mono,
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
  },
});
