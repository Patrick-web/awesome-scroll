import { Button, Host, Row, Spacer, Text } from '@expo/ui';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Feed } from '@/components/Feed';
import { colors, fonts } from '@/constants/theme';
import { useFeed, type FeedSource } from '@/hooks/useFeed';
import { PASTED_CATEGORY, useList } from '@/hooks/useIndex';
import { rememberPasted, toggleFollow, useStore } from '@/lib/store';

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

  const { followed } = useStore();
  const isFollowing = !!list && followed.some((l) => l.key === list.key);
  // The logo comes from parsing the README, so it rides on the items.
  const logo = feed.items[0]?.list.logo;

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
        <Host matchContents={{ vertical: true }} style={styles.headerHost} colorScheme="dark" seedColor={colors.accent}>
          <Row spacing={8} alignment="center">
            <Button label="‹ Back" variant="text" onPress={back} />
            <Text
              numberOfLines={1}
              textStyle={{ fontFamily: fonts.mono, fontSize: 17, fontWeight: '700', color: colors.text }}
            >
              {list?.title ?? `${owner}/${repo}`}
            </Text>
            <Spacer />
            {list ? (
              <Button
                label={isFollowing ? 'Following' : '+ Follow'}
                variant={isFollowing ? 'outlined' : 'filled'}
                onPress={() => toggleFollow({ ...list, logo: logo ?? list.logo })}
              />
            ) : null}
          </Row>
        </Host>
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
  headerHost: { width: '100%', minHeight: HEADER_HEIGHT, paddingLeft: 8, paddingRight: 16, justifyContent: 'center' },
});
