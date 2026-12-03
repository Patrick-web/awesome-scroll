import { useEffect, useMemo, useState } from 'react';
import { Animated, Platform, StyleSheet, View } from 'react-native';

import { colors } from '@/constants/theme';
import { getReadme, prefetchReadme } from '@/lib/readmeCache';
import { PREVIEW_CHARS, readmeToHtml } from '@/lib/readmeHtml';
import type { FeedItem } from '@/lib/types';

import { ReadmeSlot } from './ReadmeSlot';
import { SiteSlot } from './SiteSlot';

/**
 * Where a card's artwork sits, relative to the card's top-left. It differs per
 * card: the artwork flexes to fill whatever the title and description leave.
 */
export type ArtworkRect = { x: number; y: number; width: number; height: number };

/** README slots: previous, current and next card. */
const README_SLOTS = 3;
/** README text is fetched this many cards past the next one. */
const PREFETCH_AHEAD = 3;
/** A site loads only after the card has been current this long (fast swipes skip it). */
const SITE_SETTLE_MS = 350;
/** Slides are full-bleed now; kept as a constant in case cards get rounded again. */
const RADIUS = 0;
const NATIVE_DRIVER = Platform.OS !== 'web';
/** Keeps a slot's WebView alive (and sized) while its card hasn't been measured yet. */
const HIDDEN: ArtworkRect = { x: 0, y: 0, width: 1, height: 1 };

/** Rendered preview HTML by repo, so revisiting a card skips markdown parsing. */
const htmlCache = new Map<string, string>();
const HTML_CACHE_MAX = 40;

async function previewHtml(item: FeedItem): Promise<string> {
  const ref = item.github!;
  const key = `${ref.owner}/${ref.repo}`.toLowerCase();
  const hit = htmlCache.get(key);
  if (hit != null) return hit;
  const html = readmeToHtml(await getReadme(ref), ref, { maxChars: PREVIEW_CHARS });
  htmlCache.set(key, html);
  if (htmlCache.size > HTML_CACHE_MAX) htmlCache.delete(htmlCache.keys().next().value!);
  return html;
}

type Props = {
  items: FeedItem[];
  /** Index of the card on screen. */
  current: number;
  /** Height of one card (one page of the pager). */
  pageHeight: number;
  /** Artwork rect per item id, as measured by each card. */
  rects: Record<string, ArtworkRect>;
  /** The pager's vertical scroll offset. */
  scrollY: Animated.Value;
  /** False when the screen is in the background: the site slot unloads. */
  active: boolean;
  /** README text starts below this (status bar and header sit over the slide's top). */
  contentInsetTop: number;
  /** A slot started (true) or stopped (false) showing an item's live preview. */
  onShown: (id: string, shown: boolean) => void;
  /** An item has no live preview (its README couldn't be loaded). */
  onFailed: (id: string) => void;
};

/**
 * A fixed set of WebViews layered over the feed, moved with the scroll so each
 * one sits exactly over a card's artwork. Cards never own a WebView: swiping
 * only re-targets these slots, so no native view is created or destroyed.
 *
 * - 3 README slots hold cards current-1, current and current+1 (slot = index % 3),
 *   so the next card's README is already painted when you swipe to it.
 * - 1 site slot shows the current card's website once you stop on it.
 *
 * The layer ignores touches; taps and swipes reach the cards and the list.
 * The card's own image stays underneath until a slot reports it has painted.
 */
export function PreviewPool({
  items,
  current,
  pageHeight,
  rects,
  scrollY,
  active,
  contentInsetTop,
  onShown,
  onFailed,
}: Props) {
  const slotIndex: (number | null)[] = Array.from({ length: README_SLOTS }, () => null);
  for (let i = Math.max(0, current - 1); i <= Math.min(items.length - 1, current + 1); i++)
    slotIndex[i % README_SLOTS] = i;

  useEffect(() => {
    for (let i = current + 2; i <= current + 1 + PREFETCH_AHEAD && i < items.length; i++) {
      const ref = items[i].github;
      if (ref) prefetchReadme(ref);
    }
  }, [current, items]);

  // Stale until the timer fires, so `settled === current` means "has stayed here".
  const [settled, setSettled] = useState<number | null>(null);
  useEffect(() => {
    const t = setTimeout(() => setSettled(current), SITE_SETTLE_MS);
    return () => clearTimeout(t);
  }, [current]);
  const siteItem = active && settled === current ? items[current] : undefined;
  const siteIndex = siteItem && !siteItem.github ? current : null;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {slotIndex.map((index, k) => (
        <ReadmeFrame
          key={k}
          item={index == null ? undefined : items[index]}
          index={index}
          pageHeight={pageHeight}
          rect={index == null ? undefined : rects[items[index].id]}
          scrollY={scrollY}
          padTop={contentInsetTop}
          onShown={onShown}
          onFailed={onFailed}
        />
      ))}
      <SiteFrame
        item={siteIndex == null ? undefined : items[siteIndex]}
        index={siteIndex ?? current}
        pageHeight={pageHeight}
        rect={siteIndex == null ? undefined : rects[items[siteIndex].id]}
        scrollY={scrollY}
        onShown={onShown}
        onFailed={onFailed}
        padTop={contentInsetTop}
      />
    </View>
  );
}

type FrameProps = {
  item: FeedItem | undefined;
  index: number | null;
  pageHeight: number;
  /** Unknown until the card has laid out; the slot stays hidden until then. */
  rect: ArtworkRect | undefined;
  scrollY: Animated.Value;
  padTop?: number;
  onShown: (id: string, shown: boolean) => void;
  onFailed: (id: string) => void;
};

/** Positions a slot over card `index` and fades it in once its content has painted. */
function useFrame({ item, index, pageHeight, rect, scrollY, onShown }: FrameProps) {
  const [opacity] = useState(() => new Animated.Value(0));
  const [readyId, setReadyId] = useState<string | null>(null);
  const shown = item != null && rect != null && readyId === item.id;

  useEffect(() => {
    Animated.timing(opacity, {
      toValue: shown ? 1 : 0,
      duration: shown ? 160 : 0,
      useNativeDriver: NATIVE_DRIVER,
    }).start();
  }, [shown, opacity]);

  const shownId = shown ? item.id : null;
  useEffect(() => {
    if (!shownId) return;
    onShown(shownId, true);
    return () => onShown(shownId, false);
  }, [shownId, onShown]);

  const r = rect ?? HIDDEN;
  const top = (index ?? -10) * pageHeight + r.y;
  const translateY = useMemo(() => Animated.subtract(top, scrollY), [top, scrollY]);
  const style = [styles.frame, { left: r.x, width: r.width, height: r.height, opacity, transform: [{ translateY }] }];
  return { style, setReadyId };
}

function ReadmeFrame(props: FrameProps) {
  const { item } = props;
  const { style, setReadyId } = useFrame(props);
  const [content, setContent] = useState<{ id: string; html: string } | null>(null);

  const id = item?.id;
  const repo = item?.github;
  useEffect(() => {
    if (!id || !repo || !item) return;
    let live = true;
    previewHtml(item).then(
      (html) => live && setContent({ id, html }),
      () => live && props.onFailed(id),
    );
    return () => {
      live = false;
    };
    // `item` is identified by its id.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const html = content && content.id === id ? content.html : null;
  const onReady = () => {
    if (content) setReadyId(content.id);
  };

  return (
    <Animated.View style={style}>
      <ReadmeSlot html={html} onReady={onReady} padTop={props.padTop ?? 0} />
    </Animated.View>
  );
}

function SiteFrame(props: FrameProps) {
  const { item } = props;
  const { style, setReadyId } = useFrame(props);
  const url = item?.url ?? null;
  const id = item?.id ?? null;

  // Unloading (or switching sites) hides the slot until the next page paints.
  const [lastId, setLastId] = useState(id);
  if (lastId !== id) {
    setLastId(id);
    setReadyId(null);
  }

  return (
    <Animated.View style={style}>
      <SiteSlot url={url} padTop={props.padTop ?? 0} onReady={() => id && setReadyId(id)} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  frame: {
    position: 'absolute',
    top: 0,
    borderRadius: RADIUS,
    overflow: 'hidden',
    backgroundColor: colors.surface,
  },
});
