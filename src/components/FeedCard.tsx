import { Button, Column, Host, Row, Text } from '@expo/ui';
import { Image } from 'expo-image';
import { memo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text as RNText, View } from 'react-native';

import { colors, tintFor } from '@/constants/theme';
import { previewImageUrl } from '@/lib/github';
import { displayHost, openLink, shareItem, tapFeedback } from '@/lib/links';
import { toggleSaved } from '@/lib/store';
import type { FeedItem } from '@/lib/types';

const DOUBLE_TAP_MS = 280;

type Props = {
  item: FeedItem;
  height: number;
  saved: boolean;
  /** Space reserved at the top (safe area plus any header) and bottom (tab bar). */
  insetTop: number;
  insetBottom: number;
};

/**
 * One full-screen feed page. Tap the artwork to open the link, double-tap to
 * save. GitHub repos show GitHub's preview card; other links get a tinted
 * placeholder with the domain.
 */
export const FeedCard = memo(function FeedCard({ item, height, saved, insetTop, insetBottom }: Props) {
  const [burst, setBurst] = useState(false);
  const lastTap = useRef(0);
  const singleTapTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const save = () => {
    const nowSaved = toggleSaved(item);
    tapFeedback();
    if (nowSaved) {
      setBurst(true);
      setTimeout(() => setBurst(false), 650);
    }
  };

  // Single tap opens, double tap saves. The single tap waits briefly so a
  // double tap doesn't also open the link.
  const onArtworkPress = () => {
    const now = Date.now();
    if (now - lastTap.current < DOUBLE_TAP_MS) {
      clearTimeout(singleTapTimer.current);
      lastTap.current = 0;
      if (!saved) save();
      else {
        tapFeedback();
        setBurst(true);
        setTimeout(() => setBurst(false), 650);
      }
      return;
    }
    lastTap.current = now;
    singleTapTimer.current = setTimeout(() => openLink(item.url, item.name), DOUBLE_TAP_MS);
  };

  const crumbs = [item.list.title, ...item.path].join('  ›  ');
  const host = displayHost(item.url);

  return (
    <View style={[styles.page, { height, paddingTop: insetTop + 12, paddingBottom: insetBottom + 16 }]}>
      <Host matchContents={{ vertical: true }} style={styles.fullWidth} colorScheme="dark">
        <Text numberOfLines={2} textStyle={{ fontSize: 13, color: colors.textMuted, fontWeight: '600' }}>
          {crumbs}
        </Text>
      </Host>

      <Pressable
        onPress={onArtworkPress}
        style={styles.artwork}
        accessibilityRole="button"
        accessibilityLabel={`Open ${item.name}. Double-tap to save.`}
      >
        {item.github ? (
          <Image
            source={{ uri: previewImageUrl(item.github) }}
            style={styles.preview}
            contentFit="contain"
            transition={200}
            cachePolicy="disk"
            recyclingKey={item.id}
          />
        ) : (
          <View style={[styles.placeholder, { backgroundColor: tintFor(item.url) }]}>
            <RNText style={styles.placeholderInitial}>{item.name.slice(0, 1).toUpperCase()}</RNText>
            <RNText style={styles.placeholderHost} numberOfLines={1}>
              {host}
            </RNText>
          </View>
        )}
        {burst && (
          <View style={styles.burst} pointerEvents="none">
            <RNText style={styles.burstHeart}>♥</RNText>
          </View>
        )}
      </Pressable>

      <Host matchContents={{ vertical: true }} style={styles.fullWidth} colorScheme="dark" seedColor={colors.accent}>
        <Column spacing={8}>
          <Text numberOfLines={2} textStyle={{ fontSize: 28, fontWeight: '800', color: colors.text }}>
            {item.name}
          </Text>
          {item.description ? (
            <Text numberOfLines={5} textStyle={{ fontSize: 16, lineHeight: 22, color: colors.text }}>
              {item.description}
            </Text>
          ) : null}
          <Text numberOfLines={1} textStyle={{ fontSize: 13, color: colors.link }}>
            {host}
          </Text>
          <Row spacing={10} alignment="center" style={{ paddingTop: 6 }}>
            <Button label="↗ Open" onPress={() => openLink(item.url, item.name)} />
            <Button label={saved ? '♥ Saved' : '♡ Save'} variant={saved ? 'filled' : 'outlined'} onPress={save} />
            <Button label="Share" variant="text" onPress={() => void shareItem(item)} />
          </Row>
        </Column>
      </Host>
    </View>
  );
});

const styles = StyleSheet.create({
  page: {
    width: '100%',
    paddingHorizontal: 20,
    gap: 16,
    backgroundColor: colors.background,
  },
  fullWidth: { width: '100%' },
  artwork: {
    flex: 1,
    minHeight: 120,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    justifyContent: 'center',
  },
  preview: { width: '100%', height: '100%' },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  placeholderInitial: { fontSize: 96, fontWeight: '900', color: '#FFFFFFDD' },
  placeholderHost: { fontSize: 16, color: '#FFFFFFAA' },
  burst: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  burstHeart: {
    fontSize: 120,
    color: colors.accent,
    textShadowColor: '#000000AA',
    textShadowRadius: 16,
  },
});
