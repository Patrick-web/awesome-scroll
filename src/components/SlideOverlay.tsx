import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, tintFor } from '@/constants/theme';
import { repoUrl } from '@/lib/github';
import { displayHost, expand, openLink, openRepoFeed, shareItem, tapFeedback } from '@/lib/links';
import { toggleFollow, toggleSaved } from '@/lib/store';
import type { AwesomeList, FeedItem } from '@/lib/types';

import { RailButton, RailIcon, type RailIconName } from './RailButton';

const ICONS = {
  saved: { sf: 'heart.fill', glyph: '♥' },
  save: { sf: 'heart', glyph: '♡' },
  share: { sf: 'square.and.arrow.up', glyph: '⇪' },
  expand: { sf: 'arrow.up.left.and.arrow.down.right', glyph: '⤢' },
  github: { sf: 'chevron.left.forwardslash.chevron.right', glyph: '</>' },
  follow: { sf: 'plus', glyph: '+' },
  following: { sf: 'checkmark', glyph: '✓' },
} satisfies Record<string, RailIconName>;

type Props = {
  item: FeedItem;
  /** The item's channel (its awesome list), with title and logo. */
  channel: AwesomeList;
  saved: boolean;
  followed: boolean;
  /** True when this feed already is the channel's feed, so tapping it does nothing. */
  inChannel: boolean;
  insetTop: number;
  insetBottom: number;
  onBurst: () => void;
};

/**
 * Everything drawn on top of a slide's live preview: readability gradients,
 * the channel, name, description and section tags (bottom left), and the
 * button rail (right). Empty areas let touches through to the slide and the
 * pager underneath, so swiping and tap/double-tap still work.
 */
export const SlideOverlay = memo(function SlideOverlay({
  item,
  channel,
  saved,
  followed,
  inChannel,
  insetTop,
  insetBottom,
  onBurst,
}: Props) {
  const save = () => {
    if (toggleSaved(item)) onBurst();
    tapFeedback();
  };
  const follow = () => {
    toggleFollow(channel);
    tapFeedback();
  };
  const openChannel = () => {
    if (!inChannel) openRepoFeed(channel);
  };

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <LinearGradient
        colors={['#000000A6', '#00000000']}
        style={[styles.topScrim, { height: insetTop + 72 }]}
        pointerEvents="none"
      />
      <LinearGradient
        // Opaque enough behind the text that README text underneath can't compete.
        colors={['#0B0B1000', '#0B0B10CC', '#0B0B10F5', '#0B0B10']}
        locations={[0, 0.3, 0.55, 1]}
        style={styles.bottomScrim}
        pointerEvents="none"
      />

      <View style={[styles.info, { bottom: insetBottom + 16 }]} pointerEvents="box-none">
        <Pressable onPress={openChannel} hitSlop={6} style={styles.channelRow} accessibilityRole="link">
          <Text style={styles.channel} numberOfLines={1}>
            @{channel.title}
          </Text>
        </Pressable>
        <View pointerEvents="none" style={styles.textBlock}>
          <Text style={styles.name} numberOfLines={2}>
            {item.name}
          </Text>
          {item.description ? (
            <Text style={styles.description} numberOfLines={3}>
              {item.description}
            </Text>
          ) : null}
          {item.path.length ? (
            <Text style={styles.tags} numberOfLines={1}>
              {item.path.map((p) => `#${p.replace(/\s+/g, '')}`).join('  ')}
            </Text>
          ) : null}
          <Text style={styles.host} numberOfLines={1}>
            {displayHost(item.url)}
          </Text>
        </View>
      </View>

      <View style={[styles.rail, { bottom: insetBottom + 16 }]} pointerEvents="box-none">
        <View style={styles.avatarWrap}>
          <Pressable onPress={openChannel} accessibilityRole="button" accessibilityLabel={`Open ${channel.title}`}>
            <ChannelAvatar channel={channel} />
          </Pressable>
          <Pressable
            onPress={follow}
            hitSlop={10}
            style={[styles.followBadge, followed && styles.followBadgeOn]}
            accessibilityRole="button"
            accessibilityLabel={followed ? `Unfollow ${channel.title}` : `Follow ${channel.title}`}
          >
            <RailIcon name={followed ? ICONS.following : ICONS.follow} size={14} color={followed ? colors.accent : '#fff'} />
          </Pressable>
        </View>
        <RailButton
          icon={saved ? ICONS.saved : ICONS.save}
          color={saved ? colors.accent : colors.text}
          bounce={saved}
          label={saved ? 'Saved' : 'Save'}
          onPress={save}
        />
        <RailButton icon={ICONS.share} label="Share" onPress={() => void shareItem(item)} />
        <RailButton icon={ICONS.expand} label="Open" onPress={() => expand(item)} />
        {item.github ? (
          <RailButton
            icon={ICONS.github}
            label="GitHub"
            onPress={() => openLink(repoUrl(item.github!), item.name)}
            accessibilityLabel="Open on GitHub"
          />
        ) : null}
      </View>
    </View>
  );
});

/** The list's logo in a circle, or its first letter on a tint picked from its key. */
export function ChannelAvatar({ channel, size = 48 }: { channel: Pick<AwesomeList, 'key' | 'title' | 'logo'>; size?: number }) {
  const shape = { width: size, height: size, borderRadius: size / 2 };
  const letter = channel.title.replace(/^awesome[\s-]*/i, '').slice(0, 1).toUpperCase() || 'A';
  return (
    <View style={[styles.avatar, shape, { backgroundColor: tintFor(channel.key) }]}>
      <Text style={[styles.avatarLetter, { fontSize: size * 0.45 }]}>{letter}</Text>
      {channel.logo ? (
        <Image
          source={{ uri: channel.logo }}
          // Some "logos" are wide banners; fit the whole thing, with a little margin.
          style={[StyleSheet.absoluteFill, { backgroundColor: '#fff' }]}
          contentFit="contain"
          contentPosition="center"
          cachePolicy="disk"
          transition={150}
        />
      ) : null}
    </View>
  );
}

const shadow = { textShadowColor: '#000000CC', textShadowRadius: 6 } as const;

const styles = StyleSheet.create({
  topScrim: { position: 'absolute', top: 0, left: 0, right: 0 },
  bottomScrim: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '58%' },
  info: { position: 'absolute', left: 16, right: 84, gap: 6 },
  channelRow: { alignSelf: 'flex-start' },
  channel: { fontSize: 15, fontWeight: '800', color: colors.text, ...shadow },
  textBlock: { gap: 6 },
  name: { fontSize: 24, fontWeight: '800', color: colors.text, ...shadow },
  description: { fontSize: 15, lineHeight: 20, color: '#E8E8F0', ...shadow },
  tags: { fontSize: 13, fontWeight: '700', color: colors.text, opacity: 0.9, ...shadow },
  host: { fontSize: 12, color: colors.link, ...shadow },
  rail: { position: 'absolute', right: 8, width: 64, alignItems: 'center', gap: 18 },
  avatarWrap: { alignItems: 'center', marginBottom: 6 },
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: colors.text,
  },
  avatarLetter: { fontWeight: '900', color: '#FFFFFFE6' },
  followBadge: {
    position: 'absolute',
    bottom: -9,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  followBadgeOn: { backgroundColor: colors.text },
});
