import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, fonts } from '@/constants/theme';
import { showDialog } from '@/lib/dialog';
import { haptic, toggleHaptic } from '@/lib/haptics';
import { openRepoFeed } from '@/lib/links';
import { forgetPasted, toggleFollow } from '@/lib/store';
import type { AwesomeList } from '@/lib/types';

import { ChannelAvatar } from './SlideOverlay';

type Props = {
  list: AwesomeList;
  /** What long-press offers: unfollowing, or removing a pasted list from recents. */
  kind: 'followed' | 'pasted';
  /** Drop shadow on the label, for chips drawn over a feed. */
  overMedia?: boolean;
};

/** A list's avatar with its short name. Tap opens its feed. */
export function ChannelChip({ list, kind, overMedia }: Props) {
  const onLongPress = () => {
    haptic('longPress');
    if (kind === 'followed')
      showDialog({
        title: `Unfollow ${list.title}?`,
        message: 'Its links leave your Following feed.',
        confirmLabel: 'Unfollow',
        destructive: true,
        onConfirm: () => toggleHaptic(toggleFollow(list)),
      });
    else
      showDialog({
        title: `Remove ${list.title} from recents?`,
        confirmLabel: 'Remove',
        destructive: true,
        onConfirm: () => {
          forgetPasted(list.key);
          haptic('off');
        },
      });
  };
  return (
    <Pressable
      onPress={() => openRepoFeed(list)}
      onLongPress={onLongPress}
      style={({ pressed }) => [styles.chip, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={list.title}
      accessibilityHint={kind === 'followed' ? 'Long-press to unfollow' : 'Long-press to remove from recents'}
    >
      <ChannelAvatar channel={list} size={52} ringColor={overMedia ? colors.text : colors.border} />
      <Text style={[styles.label, overMedia && styles.shadow]} numberOfLines={1}>
        {list.title.replace(/^awesome[\s-]*/i, '') || list.title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: { alignItems: 'center', width: 68, gap: 6 },
  pressed: { opacity: 0.6 },
  label: { fontFamily: fonts.mono, fontSize: 12, fontWeight: '600', color: colors.text, maxWidth: 68 },
  shadow: { textShadowColor: '#000000CC', textShadowRadius: 4, fontWeight: '700' },
});
