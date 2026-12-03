import { Button, Host, Row, Text } from '@expo/ui';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Feed } from '@/components/Feed';
import { colors } from '@/constants/theme';
import { useFeed, type FeedSource } from '@/hooks/useFeed';
import { useList } from '@/hooks/useIndex';

const HEADER_HEIGHT = 52;

/** Feed of a single awesome list, shuffled with unseen items first. */
export default function TopicScreen() {
  const { owner, repo } = useLocalSearchParams<{ owner: string; repo: string }>();
  const insets = useSafeAreaInsets();
  const { list, lists, error: indexError, retry } = useList(`${owner}/${repo}`);
  const source = useMemo<FeedSource | undefined>(() => (list ? { kind: 'topic', list } : undefined), [list]);
  const feed = useFeed(source);

  const notFound = lists && !list ? `No awesome list called ${owner}/${repo} in the index.` : undefined;
  const back = () => (router.canGoBack() ? router.back() : router.replace('/topics'));

  return (
    <View style={styles.root}>
      <Feed
        items={feed.items}
        loading={!indexError && !notFound && (feed.loading || !lists)}
        error={indexError ?? notFound ?? feed.error}
        onRetry={indexError ? retry : feed.refresh}
        insetTop={insets.top + HEADER_HEIGHT}
        insetBottom={insets.bottom}
      />
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <Host matchContents={{ vertical: true }} style={styles.headerHost} colorScheme="dark" seedColor={colors.accent}>
          <Row spacing={8} alignment="center">
            <Button label="‹ Back" variant="text" onPress={back} />
            <Text numberOfLines={1} textStyle={{ fontSize: 17, fontWeight: '700', color: colors.text }}>
              {list?.title ?? `${owner}/${repo}`}
            </Text>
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
    backgroundColor: colors.background,
  },
  headerHost: { width: '100%', minHeight: HEADER_HEIGHT, paddingHorizontal: 8, justifyContent: 'center' },
});
