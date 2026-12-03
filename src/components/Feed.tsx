import { Button, Column, Host, Text } from '@expo/ui';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type ListViewToken,
} from 'react-native';

import { colors } from '@/constants/theme';
import { PREFETCH_THRESHOLD } from '@/hooks/useFeed';
import { markSeen, useStore } from '@/lib/store';
import type { FeedItem } from '@/lib/types';

import { FeedCard } from './FeedCard';

type Props = {
  items: FeedItem[];
  loading: boolean;
  error?: string;
  onEndReached?: () => void;
  onRetry?: () => void;
  insetTop: number;
  insetBottom: number;
};

const VIEWABILITY = { itemVisiblePercentThreshold: 60 };

/** Full-screen vertical pager: one card per screen, swipe up for the next. */
export function Feed({ items, loading, error, onEndReached, onRetry, insetTop, insetBottom }: Props) {
  const [height, setHeight] = useState(0);
  const { saved } = useStore();
  const savedIds = useMemo(() => new Set(saved.map((i) => i.id)), [saved]);

  // FlatList requires onViewableItemsChanged to keep a stable identity, so it
  // reads the latest props through refs that are updated after each render.
  const endRef = useRef(onEndReached);
  const countRef = useRef(items.length);
  useEffect(() => {
    endRef.current = onEndReached;
    countRef.current = items.length;
  });
  const [onViewableItemsChanged] = useState(
    () =>
      ({ viewableItems }: { viewableItems: (ListViewToken & { item: FeedItem })[] }) => {
        for (const v of viewableItems) {
          if (!v.isViewable) continue;
          markSeen(v.item.id);
          if (v.index != null && v.index >= countRef.current - PREFETCH_THRESHOLD) endRef.current?.();
        }
      },
  );

  const onLayout = (e: LayoutChangeEvent) => setHeight(Math.round(e.nativeEvent.layout.height));

  const renderItem = useCallback(
    ({ item }: { item: FeedItem }) => (
      <FeedCard
        item={item}
        height={height}
        saved={savedIds.has(item.id)}
        insetTop={insetTop}
        insetBottom={insetBottom}
      />
    ),
    [height, savedIds, insetTop, insetBottom],
  );

  const getItemLayout = useCallback(
    (_: unknown, index: number) => ({ length: height, offset: height * index, index }),
    [height],
  );

  return (
    <View style={styles.root} onLayout={onLayout}>
      {height > 0 && items.length > 0 && (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          getItemLayout={getItemLayout}
          pagingEnabled
          snapToInterval={height}
          snapToAlignment="start"
          decelerationRate="fast"
          disableIntervalMomentum
          showsVerticalScrollIndicator={false}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={VIEWABILITY}
          windowSize={3}
          initialNumToRender={2}
          maxToRenderPerBatch={2}
          removeClippedSubviews
          ListFooterComponent={
            loading ? (
              <View style={[styles.center, { height }]}>
                <ActivityIndicator color={colors.accent} />
              </View>
            ) : undefined
          }
        />
      )}

      {items.length === 0 && (
        <View style={[styles.center, styles.fill]}>
          {loading ? (
            <ActivityIndicator size="large" color={colors.accent} />
          ) : (
            <Host matchContents colorScheme="dark" seedColor={colors.accent}>
              <Column spacing={12} alignment="center" style={{ padding: 24 }}>
                <Text textStyle={{ fontSize: 18, fontWeight: '700', color: colors.text, textAlign: 'center' }}>
                  {error ?? 'Nothing here yet.'}
                </Text>
                {onRetry ? <Button label="Try again" onPress={onRetry} /> : null}
              </Column>
            </Host>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  fill: { ...StyleSheet.absoluteFill },
  center: { alignItems: 'center', justifyContent: 'center' },
});
