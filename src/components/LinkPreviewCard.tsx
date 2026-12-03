import { Image } from 'expo-image';
import { memo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ICON } from '@/constants/icons';
import { colors, fonts, tintFor } from '@/constants/theme';
import { haptic } from '@/lib/haptics';
import { displayHost, openLink, shareItem } from '@/lib/links';
import { useLinkPreview } from '@/lib/linkPreview';
import { removeSaved } from '@/lib/store';
import type { FeedItem } from '@/lib/types';

import { IconButton } from './SheetHeader';

/**
 * A saved link drawn like a link preview in a chat app: the page's card image,
 * then the site, title and description, with share and unsave at the bottom.
 */
export const LinkPreviewCard = memo(function LinkPreviewCard({ item }: { item: FeedItem }) {
  const preview = useLinkPreview(item);
  const [imageFailed, setImageFailed] = useState(false);
  const [iconFailed, setIconFailed] = useState(false);
  const host = item.github ? 'github.com' : displayHost(item.url);
  const image = !imageFailed ? preview?.image : undefined;
  const description = item.description || preview?.description;

  return (
    <Pressable
      onPress={() => openLink(item.url, item.name)}
      accessibilityRole="link"
      accessibilityLabel={`${item.name}, ${host}`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={[styles.media, { backgroundColor: tintFor(item.url) }]}>
        {image ? (
          <Image
            source={{ uri: image }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            transition={200}
            cachePolicy="disk"
            recyclingKey={item.id}
            onError={() => setImageFailed(true)}
          />
        ) : (
          <View style={styles.placeholder}>
            <Text style={styles.placeholderInitial}>{item.name.slice(0, 1).toUpperCase()}</Text>
            <Text style={styles.placeholderHost} numberOfLines={1}>
              {host}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.body}>
        <View style={styles.siteRow}>
          {preview?.icon && !iconFailed ? (
            <Image
              source={{ uri: preview.icon }}
              style={styles.favicon}
              cachePolicy="disk"
              onError={() => setIconFailed(true)}
            />
          ) : null}
          <Text style={styles.site} numberOfLines={1}>
            {preview?.siteName ?? host}
          </Text>
        </View>
        <Text style={styles.title} numberOfLines={2}>
          {item.name}
        </Text>
        {description ? (
          <Text style={styles.description} numberOfLines={2}>
            {description}
          </Text>
        ) : null}
        <View style={styles.footer}>
          <Text style={styles.from} numberOfLines={1}>
            {`from ${item.list.title}`}
          </Text>
          <IconButton icon={ICON.share} label={`Share ${item.name}`} onPress={() => void shareItem(item)} />
          <IconButton
            icon={ICON.saved}
            label={`Remove ${item.name} from saved`}
            color={colors.accent}
            onPress={() => {
              removeSaved(item.id);
              haptic('off');
            }}
          />
        </View>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  pressed: { opacity: 0.85 },
  media: { width: '100%', aspectRatio: 1.91 },
  placeholder: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4, padding: 16 },
  placeholderInitial: { fontFamily: fonts.mono, fontSize: 44, fontWeight: '800', color: colors.text, opacity: 0.9 },
  placeholderHost: { fontFamily: fonts.mono, fontSize: 14, color: colors.textMuted },
  body: { paddingHorizontal: 14, paddingTop: 12, paddingBottom: 4, gap: 4 },
  siteRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  favicon: { width: 16, height: 16, borderRadius: 4 },
  site: {
    fontFamily: fonts.mono,
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.4,
    color: colors.textFaint,
    textTransform: 'uppercase',
  },
  title: { fontFamily: fonts.mono, fontSize: 17, fontWeight: '700', color: colors.text, lineHeight: 22 },
  description: { fontFamily: fonts.sans, fontSize: 14, color: colors.textMuted, lineHeight: 19 },
  footer: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  from: { fontFamily: fonts.mono, flex: 1, fontSize: 13, color: colors.textFaint },
});
