import { Image } from 'expo-image';
import { memo, useRef } from 'react';
import { Pressable, StyleSheet, Text as RNText, View, type LayoutChangeEvent } from 'react-native';

import { colors, fonts, tintFor } from '@/constants/theme';
import { previewImageUrl } from '@/lib/github';
import { haptic } from '@/lib/haptics';
import { displayHost, expand } from '@/lib/links';
import { toggleSaved } from '@/lib/store';
import type { FeedItem } from '@/lib/types';

const DOUBLE_TAP_MS = 280;

type Props = {
  item: FeedItem;
  height: number;
  saved: boolean;
  /** Shows the heart burst; the feed draws it above the live preview layer. */
  onBurst: () => void;
  /** Reports the slide's area, so the feed can lay the live preview over it. */
  onArtworkLayout: (id: string, e: LayoutChangeEvent) => void;
};

/**
 * The bottom layer of one full-screen slide: a placeholder (GitHub's preview
 * card, or a tinted card with the domain) that shows until the live README or
 * site fades in over it, and the tap target for the whole slide. Tap expands,
 * double-tap saves. The name, description and button rail are drawn by
 * `SlideOverlay`, above the live preview.
 */
export const FeedCard = memo(function FeedCard({ item, height, saved, onBurst, onArtworkLayout }: Props) {
  const lastTap = useRef(0);
  const singleTapTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Single tap expands, double tap saves. The single tap waits briefly so a
  // double tap doesn't also expand.
  const onPress = () => {
    const now = Date.now();
    if (now - lastTap.current < DOUBLE_TAP_MS) {
      clearTimeout(singleTapTimer.current);
      lastTap.current = 0;
      if (!saved) toggleSaved(item);
      haptic('success');
      onBurst();
      return;
    }
    lastTap.current = now;
    singleTapTimer.current = setTimeout(() => expand(item), DOUBLE_TAP_MS);
  };

  return (
    <Pressable
      onPress={onPress}
      onLayout={(e) => onArtworkLayout(item.id, e)}
      style={[styles.page, { height }]}
      accessibilityRole="button"
      accessibilityLabel={`Expand ${item.name}. Double-tap to save.`}
    >
      {item.github ? (
        <Image
          source={{ uri: previewImageUrl(item.github) }}
          style={styles.fill}
          contentFit="contain"
          transition={200}
          cachePolicy="disk"
          recyclingKey={item.id}
        />
      ) : (
        <View style={[styles.fill, styles.placeholder, { backgroundColor: tintFor(item.url) }]}>
          <RNText style={styles.placeholderInitial}>{item.name.slice(0, 1).toUpperCase()}</RNText>
          <RNText style={styles.placeholderHost} numberOfLines={1}>
            {displayHost(item.url)}
          </RNText>
        </View>
      )}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  page: { width: '100%', backgroundColor: colors.surface },
  fill: { ...StyleSheet.absoluteFill },
  // Centred in the top part of the slide, clear of the overlay text at the bottom.
  placeholder: { alignItems: 'center', justifyContent: 'center', padding: 24, paddingBottom: '45%', gap: 12 },
  placeholderInitial: { fontFamily: fonts.mono, fontSize: 120, fontWeight: '800', color: '#FFFFFFDD' },
  placeholderHost: { fontFamily: fonts.mono, fontSize: 18, color: '#FFFFFFAA' },
});
