import { useIsFocused } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ListViewToken,
} from 'react-native';

import { ICON } from '@/constants/icons';
import { auroraFor, colors, fonts } from '@/constants/theme';
import { PREFETCH_THRESHOLD } from '@/hooks/useFeed';
import { channelOf, useIndex } from '@/hooks/useIndex';
import { useSlideOpen } from '@/hooks/useSlideOpen';
import { haptic } from '@/lib/haptics';
import { getSwipeTick, markSeen, useStore } from '@/lib/store';
import type { FeedItem } from '@/lib/types';

import { FeedCard } from './FeedCard';
import { LoadingVeil } from './preview/LoadingVeil';
import { PreviewPool, type ArtworkRect } from './preview/PreviewPool';
import { RailIcon } from './RailButton';
import { SlideOverlay } from './SlideOverlay';
import { TopFade } from './TopFade';

type Props = {
  items: FeedItem[];
  loading: boolean;
  error?: string;
  onEndReached?: () => void;
  onRetry?: () => void;
  /** Space kept clear at the top (status bar, header) and bottom (tab bar) for the overlay. */
  insetTop: number;
  insetBottom: number;
  /** Key of the list this feed shows, if it's a single list's feed (its channel taps do nothing). */
  channelKey?: string;
  /** Label for the button under the empty/error message (default "Try again"). */
  retryLabel?: string;
};

const VIEWABILITY = { itemVisiblePercentThreshold: 60 };
const BURST_MS = 650;

/** Slides around the current one that get an overlay (they can be on screen mid-swipe). */
const OVERLAY_RANGE = 1;

/**
 * Full-screen vertical pager, one slide per screen, in three layers:
 * 1. the list of slides (placeholder image and tap target),
 * 2. `PreviewPool`: reused WebViews showing each slide's live README or site,
 * 3. `SlideOverlay`s: text and the button rail, for the slides near the current one.
 * Layers 2 and 3 follow the scroll offset on the native thread.
 */
export function Feed({
  items,
  loading,
  error,
  onEndReached,
  onRetry,
  insetTop,
  insetBottom,
  channelKey,
  retryLabel = 'Try again',
}: Props) {
  const [height, setHeight] = useState(0);
  const { saved, followed } = useStore();
  const { lists } = useIndex();
  const savedIds = useMemo(() => new Set(saved.map((i) => i.id)), [saved]);
  const followedKeys = useMemo(() => new Set(followed.map((l) => l.key)), [followed]);
  const focused = useIsFocused();
  const [current, setCurrent] = useState(0);
  const [rects, setRects] = useState<Record<string, ArtworkRect>>({});
  const [burstKey, setBurstKey] = useState(0);
  // Items whose live preview is on screen, or that have none: their loading veil dissolves.
  const [shownIds, setShownIds] = useState<ReadonlySet<string>>(() => new Set());
  const [failedIds, setFailedIds] = useState<ReadonlySet<string>>(() => new Set());
  const onShown = useCallback((id: string, shown: boolean) => {
    setShownIds((prev) => {
      if (prev.has(id) === shown) return prev;
      const next = new Set(prev);
      if (shown) next.add(id);
      else next.delete(id);
      return next;
    });
  }, []);
  const onFailed = useCallback(
    (id: string) => setFailedIds((prev) => (prev.has(id) ? prev : new Set(prev).add(id))),
    [],
  );
  const burstTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Drives the preview layer's position on the native thread.
  const [scrollY] = useState(() => new Animated.Value(0));
  const [onScroll] = useState(() =>
    Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: Platform.OS !== 'web' }),
  );

  // Each slide reports the area the live preview covers (the whole slide).
  const onArtworkLayout = useCallback((id: string, e: LayoutChangeEvent) => {
    const { x, y, width, height: h } = e.nativeEvent.layout;
    setRects((prev) => {
      const p = prev[id];
      if (p && p.x === x && p.y === y && p.width === width && p.height === h) return prev;
      return { ...prev, [id]: { x, y, width, height: h } };
    });
  }, []);

  const onBurst = useCallback(() => {
    clearTimeout(burstTimer.current);
    setBurstKey((k) => k + 1);
    burstTimer.current = setTimeout(() => setBurstKey(0), BURST_MS);
  }, []);
  useEffect(() => () => clearTimeout(burstTimer.current), []);

  // A new feed (refresh, another topic) starts at the top.
  const firstId = items[0]?.id;
  const [feedFirstId, setFeedFirstId] = useState(firstId);
  if (feedFirstId !== firstId) {
    setFeedFirstId(firstId);
    setCurrent(0);
  }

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
          if (v.index != null) setCurrent(v.index);
          if (v.index != null && v.index >= countRef.current - PREFETCH_THRESHOLD) endRef.current?.();
        }
      },
  );

  const currentItem = items[Math.min(current, items.length - 1)];
  const burstRect = currentItem ? rects[currentItem.id] : undefined;

  // A tick when a swipe lands on a new slide (not for scrolls the app makes itself).
  const dragged = useRef(false);
  const settledPage = useRef(0);
  const onScrollBeginDrag = useCallback(() => {
    dragged.current = true;
  }, []);
  const onMomentumScrollEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (height <= 0) return;
      const page = Math.round(e.nativeEvent.contentOffset.y / height);
      if (dragged.current && page !== settledPage.current && getSwipeTick()) haptic('tick');
      dragged.current = false;
      settledPage.current = page;
    },
    [height],
  );
  // A new feed starts at the top.
  useEffect(() => {
    settledPage.current = 0;
  }, [firstId]);

  const onLayout = (e: LayoutChangeEvent) => setHeight(Math.round(e.nativeEvent.layout.height));

  const renderItem = useCallback(
    ({ item }: { item: FeedItem }) => (
      <FeedCard
        item={item}
        height={height}
        saved={savedIds.has(item.id)}
        onBurst={onBurst}
        onArtworkLayout={onArtworkLayout}
      />
    ),
    [height, savedIds, onBurst, onArtworkLayout],
  );

  const getItemLayout = useCallback(
    (_: unknown, index: number) => ({ length: height, offset: height * index, index }),
    [height],
  );

  return (
    <View style={styles.root} onLayout={onLayout}>
      {height > 0 && items.length > 0 && (
        <Animated.FlatList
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
          onScroll={onScroll}
          onScrollBeginDrag={onScrollBeginDrag}
          onMomentumScrollEnd={onMomentumScrollEnd}
          scrollEventThrottle={16}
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

      {height > 0 && items.length > 0 && (
        <PreviewPool
          items={items}
          current={Math.min(current, items.length - 1)}
          pageHeight={height}
          rects={rects}
          scrollY={scrollY}
          active={focused}
          contentInsetTop={insetTop}
          onShown={onShown}
          onFailed={onFailed}
        />
      )}

      {height > 0 &&
        overlayIndexes(current, items.length).map((index) => {
          const item = items[index];
          const channel = channelOf(item.list, lists);
          return (
            <OverlayFrame key={item.id} top={index * height} height={height} scrollY={scrollY}>
              <SlideLayer
                item={item}
                channel={channel}
                height={height}
                revealed={shownIds.has(item.id) || failedIds.has(item.id)}
                active={index === current && focused}
                saved={savedIds.has(item.id)}
                followed={followedKeys.has(channel.key)}
                inChannel={channel.key === channelKey}
                insetTop={insetTop}
                insetBottom={insetBottom}
                onBurst={onBurst}
              />
            </OverlayFrame>
          );
        })}

      {Platform.OS !== 'web' && height > 0 && items.length > 0 && <TopFade height={insetTop} />}

      {burstKey > 0 && burstRect && (
        <View
          key={burstKey}
          pointerEvents="none"
          style={[
            styles.burst,
            { left: burstRect.x, top: burstRect.y, width: burstRect.width, height: burstRect.height },
          ]}
        >
          <View style={styles.burstHeart}>
            <RailIcon name={ICON.saved} size={120} color={colors.accent} />
          </View>
        </View>
      )}

      {items.length === 0 && (
        <View style={[styles.center, styles.fill]}>
          {loading ? (
            <ActivityIndicator size="large" color={colors.accent} />
          ) : (
            <View style={styles.empty}>
              <Text style={styles.emptyText}>{error ?? 'Nothing here yet.'}</Text>
              {onRetry ? (
                <Pressable
                  onPress={onRetry}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.emptyButton, pressed && styles.pressed]}
                >
                  <Text style={styles.emptyButtonText}>{retryLabel}</Text>
                </Pressable>
              ) : null}
            </View>
          )}
        </View>
      )}
    </View>
  );
}

/** A slide's loading veil and overlay, opening together once its page is ready. */
function SlideLayer({
  revealed,
  active,
  ...overlay
}: Omit<ComponentProps<typeof SlideOverlay>, 'open'> & { revealed: boolean; active: boolean }) {
  const open = useSlideOpen(revealed, active);
  return (
    <>
      <LoadingVeil palette={auroraFor(overlay.item.id)} open={open} />
      <SlideOverlay {...overlay} open={open} />
    </>
  );
}

/** Keeps a slide's overlay over its slide while the pager scrolls (native driver). */
function OverlayFrame({
  top,
  height,
  scrollY,
  children,
}: {
  top: number;
  height: number;
  scrollY: Animated.Value;
  children: ReactNode;
}) {
  const translateY = useMemo(() => Animated.subtract(top, scrollY), [top, scrollY]);
  return (
    <Animated.View pointerEvents="box-none" style={[styles.overlay, { height, transform: [{ translateY }] }]}>
      {children}
    </Animated.View>
  );
}

function overlayIndexes(current: number, count: number): number[] {
  const out: number[] = [];
  for (let i = Math.max(0, current - OVERLAY_RANGE); i <= Math.min(count - 1, current + OVERLAY_RANGE); i++)
    out.push(i);
  return out;
}

const styles = StyleSheet.create({
  overlay: { position: 'absolute', top: 0, left: 0, right: 0 },
  root: { flex: 1, backgroundColor: colors.background, overflow: 'hidden' },
  fill: { ...StyleSheet.absoluteFill },
  center: { alignItems: 'center', justifyContent: 'center' },
  burst: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  burstHeart: { shadowColor: '#000', shadowOpacity: 0.6, shadowRadius: 16, shadowOffset: { width: 0, height: 2 } },
  empty: { width: '100%', maxWidth: 420, paddingHorizontal: 32, alignItems: 'center', gap: 16 },
  emptyText: {
    fontFamily: fonts.sans,
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 25,
    color: colors.text,
    textAlign: 'center',
  },
  emptyButton: {
    minHeight: 44,
    paddingHorizontal: 22,
    justifyContent: 'center',
    borderRadius: 22,
    backgroundColor: colors.accent,
  },
  emptyButtonText: { fontFamily: fonts.mono, fontSize: 15, fontWeight: '700', color: colors.onAccent },
  pressed: { opacity: 0.7 },
});
