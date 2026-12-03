import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import Animated, {
  Easing,
  interpolate,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { colors, fonts } from '@/constants/theme';
import { packChipGrid } from '@/lib/chipGrid';

export type ChipItem = { key: string; label: string };

const CHIP_H = 34;
const GAP = 8;
const INSET = 16;
const PAD_V = 12;
const ROWS = 3;
const COLS = 2;
const CARD_H = 56;
const CARD_R = 14;
const PER_PAGE = ROWS * COLS;
const DOTS_H = 18;
const MORPH_MS = 380;

const ROW_HEIGHT = CHIP_H + PAD_V * 2;

type Props = {
  items: ChipItem[];
  selected: string;
  onSelect: (key: string) => void;
  /** Show every chip as a paged grid of equal cards (2 × 3 per page) instead of one row. */
  expanded: boolean;
  /** Called after a chip is picked in the grid, to fold it back into a row. */
  onCollapse: () => void;
  /**
   * 0 = row, 1 = grid. Owned by the screen so a pull can drive it with the finger; this component
   * animates it to 0 or 1 when `expanded` changes.
   */
  progress: SharedValue<number>;
  /**
   * Set to how much taller the grid is than the row. The strip keeps one row's height in layout and
   * draws the grid over what's below, so the screen should move its content down by
   * `progress * extraHeight` with a transform (resizing a list every frame stops its scrolling).
   */
  extraHeight: SharedValue<number>;
};

/**
 * Category chips: one scrolling row of pills, or (expanded) pages of equal rounded cards filling the
 * width, 2 columns × 3 rows, with page dots. Each pill morphs into its card (position, size, corners,
 * fill) and back.
 */
export function CategoryChips({ items, selected, onSelect, expanded, onCollapse, progress: p, extraHeight }: Props) {
  const { width: pageWidth } = useWindowDimensions();
  const reduced = useReducedMotion();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const scrollX = useRef(0);
  const [widths, setWidths] = useState<Record<string, number>>({});
  const [page, setPage] = useState(0);
  // Whether the strip is in grid mode (stays true until the collapse animation ends).
  const [gridMode, setGridMode] = useState(expanded);

  const measured = items.length > 0 && items.every((i) => widths[i.key] != null);
  const layout = useMemo(
    () =>
      measured
        ? packChipGrid(
            items.map((i) => widths[i.key]),
            pageWidth,
            { rows: ROWS, cols: COLS, gap: GAP, cardHeight: CARD_H, inset: INSET },
          )
        : null,
    [measured, items, widths, pageWidth],
  );

  // 0 = row, 1 = grid. Chips are drawn relative to scroll offset 0 while morphing; these hold the
  // row's and the grid's scroll offsets at the start, so nothing jumps.
  const rowOff = useSharedValue(0);
  const gridOff = useSharedValue(0);

  const selectedIndex = items.findIndex((i) => i.key === selected);
  const rowTargetFor = (index: number) => {
    if (!layout || index < 0) return 0;
    const max = Math.max(0, layout.rowWidth - pageWidth);
    return Math.min(max, Math.max(0, layout.rowX[index] - INSET));
  };

  // Leaving the row (a pull starts, or expanding): draw chips relative to scroll 0, starting from
  // where they are now and heading for the selected category's page.
  const prepared = useRef(false);
  const selectedPageX = Math.max(0, Math.floor(selectedIndex / PER_PAGE)) * pageWidth;
  const prepare = () => {
    if (prepared.current) return;
    prepared.current = true;
    rowOff.set(scrollX.current);
    gridOff.set(selectedPageX);
    scrollRef.current?.scrollTo({ x: 0, animated: false });
    setGridMode(true);
    setPage(Math.max(0, Math.floor(selectedIndex / PER_PAGE)));
  };
  // A pull let go before the threshold: back to the row exactly as it was.
  const unprepare = () => {
    if (!prepared.current) return;
    prepared.current = false;
    const x = rowOff.get();
    setGridMode(false);
    requestAnimationFrame(() => {
      scrollRef.current?.scrollTo({ x, animated: false });
      rowOff.set(0);
      gridOff.set(0);
    });
  };

  const expandedSV = useSharedValue(expanded);
  useEffect(() => {
    expandedSV.set(expanded);
  }, [expanded, expandedSV]);
  useAnimatedReaction(
    () => p.get() > 0,
    (open, was) => {
      if (expandedSV.get() || open === was) return;
      if (open) runOnJS(prepare)();
      else if (was) runOnJS(unprepare)();
    },
  );

  useEffect(() => {
    if (!layout) return;
    const duration = reduced ? 0 : MORPH_MS;
    const easing = Easing.out(Easing.cubic);
    if (expanded) {
      prepare();
      const pageX = gridOff.get();
      const done = () =>
        requestAnimationFrame(() => {
          scrollRef.current?.scrollTo({ x: pageX, animated: false });
          gridOff.set(0);
          rowOff.set(0);
        });
      // From wherever the pull left it.
      p.set(
        withTiming(1, { duration: duration * (1 - p.get()), easing }, (finished) => {
          if (finished) runOnJS(done)();
        }),
      );
    } else {
      if (!prepared.current) return;
      prepared.current = false;
      const target = rowTargetFor(selectedIndex);
      gridOff.set(scrollX.current);
      rowOff.set(target);
      scrollRef.current?.scrollTo({ x: 0, animated: false });
      const done = () => {
        setGridMode(false);
        // Hand the offset back to the scroll view.
        requestAnimationFrame(() => {
          scrollRef.current?.scrollTo({ x: target, animated: false });
          rowOff.set(0);
          gridOff.set(0);
        });
      };
      p.set(
        withTiming(0, { duration, easing }, (finished) => {
          if (finished) runOnJS(done)();
        }),
      );
    }
    // Only react to expanding/collapsing, not to every layout change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expanded, !!layout]);

  const gridHeight = layout ? layout.gridHeight + PAD_V * 2 + DOTS_H : ROW_HEIGHT;
  useEffect(() => {
    extraHeight.set(gridHeight - ROW_HEIGHT);
  }, [gridHeight, extraHeight]);
  const boxStyle = useAnimatedStyle(() => ({
    height: interpolate(p.get(), [0, 1], [ROW_HEIGHT, gridHeight]),
  }));
  const dotsStyle = useAnimatedStyle(() => ({ opacity: p.get() }));

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollX.current = e.nativeEvent.contentOffset.x;
  };
  const onPageEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (expanded) setPage(Math.round(e.nativeEvent.contentOffset.x / pageWidth));
  };

  const pick = (key: string) => {
    onSelect(key);
    if (expanded) onCollapse();
  };

  // Until every chip is measured, a plain row (also how chips get measured).
  if (!layout) {
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.scroll}
        contentContainerStyle={styles.row}
      >
        {items.map((item) => (
          <View
            key={item.key}
            onLayout={(e) => {
              const w = e.nativeEvent.layout.width;
              setWidths((prev) => (prev[item.key] === w ? prev : { ...prev, [item.key]: w }));
            }}
          >
            <Chip label={item.label} selected={item.key === selected} onPress={() => pick(item.key)} />
          </View>
        ))}
      </ScrollView>
    );
  }

  const contentWidth = gridMode ? Math.max(layout.pages * pageWidth, pageWidth) : layout.rowWidth;

  return (
    <View style={styles.slot}>
      <Animated.View style={[styles.box, boxStyle]}>
        <ScrollView
          ref={scrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          pagingEnabled={gridMode}
          decelerationRate={gridMode ? 'fast' : 'normal'}
          onScroll={onScroll}
          onMomentumScrollEnd={onPageEnd}
          scrollEventThrottle={16}
          keyboardShouldPersistTaps="handled"
          style={StyleSheet.absoluteFill}
          contentContainerStyle={{ width: contentWidth }}
        >
          {items.map((item, i) => (
            <MorphChip
              key={item.key}
              p={p}
              rowOff={rowOff}
              gridOff={gridOff}
              rowX={layout.rowX[i]}
              gridX={layout.grid[i].x}
              gridY={layout.grid[i].y}
              // Rounded up, so sub-pixel layout never wraps a pill's label.
              chipWidth={Math.ceil(widths[item.key]) + 1}
              cardWidth={layout.cardWidth}
              label={item.label}
              selected={item.key === selected}
              onPress={() => pick(item.key)}
            />
          ))}
        </ScrollView>
        {layout.pages > 1 ? (
          <Animated.View
            style={[styles.dots, dotsStyle]}
            pointerEvents="none"
            accessibilityLabel={gridMode ? `Page ${page + 1} of ${layout.pages}` : undefined}
          >
            {Array.from({ length: layout.pages }, (_, i) => (
              <View key={i} style={[styles.dot, i === page && styles.dotOn]} />
            ))}
          </Animated.View>
        ) : null}
      </Animated.View>
    </View>
  );
}

/** One category: a pill in the row, a rounded card in the grid, morphing between the two. */
function MorphChip({
  p,
  rowOff,
  gridOff,
  rowX,
  gridX,
  gridY,
  chipWidth,
  cardWidth,
  label,
  selected,
  onPress,
}: {
  p: SharedValue<number>;
  rowOff: SharedValue<number>;
  gridOff: SharedValue<number>;
  rowX: number;
  gridX: number;
  gridY: number;
  chipWidth: number;
  cardWidth: number;
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const shape = useAnimatedStyle(() => ({
    width: interpolate(p.get(), [0, 1], [chipWidth, cardWidth]),
    height: interpolate(p.get(), [0, 1], [CHIP_H, CARD_H]),
    borderRadius: interpolate(p.get(), [0, 1], [CHIP_H / 2, CARD_R]),
    transform: [
      { translateX: interpolate(p.get(), [0, 1], [rowX - rowOff.get(), gridX - gridOff.get()]) },
      { translateY: interpolate(p.get(), [0, 1], [0, gridY]) },
    ],
  }));
  // Cards get a raised fill; pills are outlined only.
  const fill = useAnimatedStyle(() => ({ opacity: p.get() }));
  return (
    <Animated.View style={[styles.morph, selected && styles.chipOn, shape]}>
      {selected ? null : <Animated.View style={[StyleSheet.absoluteFill, styles.cardFill, fill]} />}
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [styles.morphPress, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        accessibilityLabel={label}
      >
        <Text style={[styles.chipText, styles.centered, selected && styles.chipTextOn]} numberOfLines={2}>
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.chip, selected && styles.chipOn, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
    >
      <Text style={[styles.chipText, selected && styles.chipTextOn]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Don't let the list below squeeze the chip row (react-native-web shrinks it to nothing).
  scroll: { flexGrow: 0, flexShrink: 0 },
  row: { paddingHorizontal: INSET, paddingVertical: PAD_V, gap: GAP },
  // Holds one row's height in layout; the box (row or grid) is drawn over whatever is below.
  slot: { height: ROW_HEIGHT, flexShrink: 0, zIndex: 1 },
  box: { position: 'absolute', top: 0, left: 0, right: 0, overflow: 'hidden' },
  morph: {
    position: 'absolute',
    left: 0,
    top: PAD_V,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  morphPress: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14 },
  cardFill: { backgroundColor: colors.surfaceRaised },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: CHIP_H,
    paddingHorizontal: 14,
    borderRadius: CHIP_H / 2,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipText: { fontFamily: fonts.sans, fontSize: 14, fontWeight: '600', color: colors.text },
  chipTextOn: { color: colors.onAccent },
  centered: { textAlign: 'center' },
  pressed: { opacity: 0.6 },
  dots: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 6,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.border },
  dotOn: { backgroundColor: colors.accent },
});
