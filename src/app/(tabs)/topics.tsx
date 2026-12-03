import * as Clipboard from 'expo-clipboard';
import { router, useIsFocused } from 'expo-router';
import { memo, useDeferredValue, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import {
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type SectionListData,
} from 'react-native';
import { SectionList, type SectionListRef } from '@legendapp/list/section-list';
import { GestureDetector, ScrollView as GestureScrollView } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CategoryChips, type ChipItem } from '@/components/CategoryChips';
import { ChannelChip } from '@/components/ChannelChip';
import { RailIcon } from '@/components/RailButton';
import { ChannelAvatar } from '@/components/SlideOverlay';
import { ICON } from '@/constants/icons';
import { colors, fonts } from '@/constants/theme';
import { useIndex } from '@/hooks/useIndex';
import { usePullToExpand } from '@/hooks/usePullToExpand';
import { useTabBarInset } from '@/hooks/useTabBarInset';
import { showDialog } from '@/lib/dialog';
import { formatStars } from '@/lib/githubTopicMeta';
import { pickRandom } from '@/lib/feed';
import { parseRepoInput } from '@/lib/github';
import { haptic, toggleHaptic } from '@/lib/haptics';
import { openRepoFeed } from '@/lib/links';
import { toggleFollow, useStore } from '@/lib/store';
import { setTabBarHidden } from '@/lib/tabBar';
import type { AwesomeList, RepoRef } from '@/lib/types';

const ALL = '__all__';
/** The web tab bar is drawn over the top of the screen. */
const WEB_TAB_BAR = 72;
const AVATAR = 40;
const ROW_HEIGHT = 68;

function openTopic(list: AwesomeList) {
  Keyboard.dismiss();
  router.push({
    pathname: '/topic/[owner]/[repo]',
    params: { owner: list.owner, repo: list.repo },
  });
}

/** Open the GitHub repo on the clipboard as a list feed. */
async function pasteLink() {
  let text = '';
  try {
    text = await Clipboard.getStringAsync();
  } catch {
    // Paste denied (iOS) or clipboard unavailable (web without permission).
  }
  const ref = parseRepoInput(text);
  haptic(ref ? 'success' : 'error');
  if (ref) openRepoFeed(ref);
  else
    showDialog({
      title: 'No GitHub repo link on the clipboard',
      message: 'Copy a link to an awesome list, like github.com/vinta/awesome-python.',
    });
}

type Section = { key: string; title: string; data: AwesomeList[] };

/**
 * Browse every awesome list in the index: search (or paste a GitHub link),
 * filter by category chip, and scroll lists grouped under sticky category
 * headers. Followed and recently pasted lists sit in a strip on top. Each
 * row can be followed in place.
 */
export default function TopicsScreen() {
  const insets = useSafeAreaInsets();
  const tabBar = useTabBarInset();
  const { lists, error, retry } = useIndex();
  const { pasted, followed } = useStore();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>(ALL);
  const deferredQuery = useDeferredValue(query);
  const listRef = useRef<SectionListRef>(null);

  const followedKeys = useMemo(() => new Set(followed.map((l) => l.key)), [followed]);
  // Followed and pasted lists remember their logos; index lists don't have one.
  const logos = useMemo(() => {
    const m = new Map<string, string>();
    for (const l of [...pasted, ...followed]) if (l.logo) m.set(l.key, l.logo);
    return m;
  }, [pasted, followed]);

  const categories = useMemo(() => {
    return [...new Set((lists ?? []).map((l) => l.category))];
  }, [lists]);

  const q = deferredQuery.trim().toLowerCase();
  const filtered = useMemo(() => {
    const matches = (lists ?? []).filter(
      (l) =>
        (category === ALL || l.category === category) &&
        (!q || l.title.toLowerCase().includes(q) || l.description.toLowerCase().includes(q) || l.key.includes(q)),
    );
    if (!q) return matches;
    // Best matches first: title starts with the query, then title contains it, then the rest;
    // curated lists before "More on GitHub" ones. Stable, so index order breaks ties.
    const rank = (l: AwesomeList) => {
      const t = l.title.toLowerCase();
      return (t.startsWith(q) ? 0 : t.includes(q) ? 2 : 4) + (l.source === 'github' ? 1 : 0);
    };
    return matches
      .map((l, i) => ({ l, i, r: rank(l) }))
      .sort((a, b) => a.r - b.r || a.i - b.i)
      .map((x) => x.l);
  }, [lists, category, q]);

  const sections = useMemo<Section[]>(() => {
    // Search results are one ranked list, without category headers.
    if (q) return filtered.length ? [{ key: 'results', title: '', data: filtered }] : [];
    const by = new Map<string, AwesomeList[]>();
    for (const l of filtered) {
      const arr = by.get(l.category);
      if (arr) arr.push(l);
      else by.set(l.category, [l]);
    }
    return [...by].map(([title, data]) => ({ key: title, title, data }));
  }, [filtered, q]);

  // A typed or pasted URL / owner/repo gets an "open as feed" card on top.
  const linkRef = useMemo(() => (/[/.]/.test(deferredQuery) ? parseRepoInput(deferredQuery) : null), [deferredQuery]);

  const yourLists = useMemo(() => {
    const seen = new Set<string>();
    const out: { list: AwesomeList; kind: 'followed' | 'pasted' }[] = [];
    const add = (list: AwesomeList, kind: 'followed' | 'pasted') => {
      if (seen.has(list.key)) return;
      seen.add(list.key);
      out.push({ list, kind });
    };
    followed.forEach((l) => add(l, 'followed'));
    pasted.forEach((l) => add(l, 'pasted'));
    return out;
  }, [followed, pasted]);

  const chipItems = useMemo<ChipItem[]>(
    () => [{ key: ALL, label: 'All' }, ...categories.map((c) => ({ key: c, label: c }))],
    [categories],
  );

  // Pull down at the top of the list to see every category as a paged grid.
  const [chipsExpanded, setChipsExpanded] = useState(false);
  const expandChips = () => {
    if (chipsExpanded) return;
    haptic('select');
    setChipsExpanded(true);
    // The grid opens at the top of the list; undo any drift from the pull.
    void listRef.current?.scrollToOffset({ offset: 0, animated: true });
  };
  // 0 = row, 1 = grid; a pull drives it directly, the chips animate the rest.
  const chipsProgress = useSharedValue(0);
  // The grid is drawn over the list; slide the list down with it (a transform, so its scroll is untouched).
  const chipsExtra = useSharedValue(0);
  const belowChips = useAnimatedStyle(() => ({
    transform: [{ translateY: chipsProgress.get() * chipsExtra.get() }],
  }));
  const pull = usePullToExpand({ progress: chipsProgress, expanded: chipsExpanded, onOpen: expandChips });
  const onListScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y;
    pull.atTop.set(y <= 1);
    if (chipsExpanded && y > 8) setChipsExpanded(false);
  };

  // The tab bar hides while the search field is focused; always bring it back when leaving.
  const isFocused = useIsFocused();
  useEffect(() => {
    if (!isFocused) setTabBarHidden(false);
  }, [isFocused]);
  useEffect(() => () => setTabBarHidden(false), []);

  const selectCategory = (c: string) => {
    if (c !== category) haptic('select');
    setCategory(c);
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  };

  const random = () => {
    const [pick] = pickRandom(filtered.length ? filtered : (lists ?? []), 1);
    if (!pick) return;
    haptic('pop');
    openTopic(pick);
  };

  const bottom = Math.max(tabBar, insets.bottom) + 16;

  const header = (
    <>
      {linkRef ? <LinkCard ref_={linkRef} /> : null}
      {category === ALL && !q && yourLists.length ? (
        <View style={styles.yourLists}>
          <Text style={[styles.sectionLabel, styles.inset]}>YOUR LISTS</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.yourListsRow}>
            {yourLists.map(({ list, kind }) => (
              <ChannelChip key={list.key} list={list} kind={kind} />
            ))}
          </ScrollView>
        </View>
      ) : null}
    </>
  );

  return (
    <View style={[styles.root, { paddingTop: Platform.OS === 'web' ? WEB_TAB_BAR : insets.top }]}>
      <View style={styles.titleRow}>
        <View style={styles.titleText}>
          <Text style={styles.title} accessibilityRole="header">
            Topics
          </Text>
        </View>
        <Pressable
          onPress={random}
          disabled={!lists?.length}
          style={({ pressed }) => [styles.roundButton, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel={category === ALL ? 'Open a random list' : `Open a random ${category} list`}
        >
          <RailIcon name={ICON.random} size={22} color={colors.text} />
        </Pressable>
      </View>

      <SearchBar
        value={query}
        onChange={setQuery}
        onFocus={() => {
          setChipsExpanded(false);
          setTabBarHidden(true);
        }}
        onBlur={() => setTabBarHidden(false)}
      />

      <CategoryChips
        items={chipItems}
        selected={category}
        onSelect={selectCategory}
        expanded={chipsExpanded}
        onCollapse={() => setChipsExpanded(false)}
        progress={chipsProgress}
        extraHeight={chipsExtra}
      />

      {!lists ? (
        error ? (
          <View style={styles.center}>
            <Text style={styles.emptyTitle}>{error}</Text>
            <PillButton label="Try again" onPress={retry} />
          </View>
        ) : (
          <Skeleton />
        )
      ) : (
        <GestureDetector gesture={pull.gesture}>
          <Animated.View style={[styles.flex, belowChips]}>
            <SectionList<AwesomeList, Section>
              ref={listRef}
              sections={sections}
              keyExtractor={(l) => l.key}
              stickySectionHeadersEnabled
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              estimatedItemSize={ROW_HEIGHT}
              // Rows hold press and follow state; remount rather than recycle them.
              recycleItems={false}
              // Rows and separators have fixed heights; section headers are measured.
              getFixedItemSize={(info) =>
                info.type === 'item'
                  ? ROW_HEIGHT
                  : info.type === 'item-separator'
                    ? StyleSheet.hairlineWidth
                    : undefined
              }
              contentContainerStyle={{ paddingBottom: bottom }}
              ListHeaderComponent={header}
              onScroll={onListScroll}
              scrollEventThrottle={16}
              // Gesture-aware scroll view, so the pull gesture and scrolling run together.
              renderScrollComponent={(props) => <GestureScrollView {...props} simultaneousWith={pull.gesture} />}
              renderSectionHeader={({ section }: { section: SectionListData<AwesomeList, Section> }) =>
                section.title ? (
                  <View style={styles.sectionHeader}>
                    <Text style={styles.sectionLabel} numberOfLines={1}>
                      {section.title.toUpperCase()}
                    </Text>
                  </View>
                ) : null
              }
              renderItem={({ item }) => (
                <TopicRow list={item} logo={logos.get(item.key)} followed={followedKeys.has(item.key)} />
              )}
              ItemSeparatorComponent={Separator}
              ListEmptyComponent={
                linkRef ? undefined : (
                  <View style={styles.empty}>
                    <Text style={styles.emptyTitle}>{`No lists match "${deferredQuery.trim()}"`}</Text>
                    <Text style={styles.emptyBody}>Paste a GitHub link to open any awesome list as a feed.</Text>
                    <PillButton icon={ICON.paste} label="Paste link" onPress={() => void pasteLink()} />
                  </View>
                )
              }
            />
          </Animated.View>
        </GestureDetector>
      )}
    </View>
  );
}

function SearchBar({
  value,
  onChange,
  onFocus,
  onBlur,
}: {
  value: string;
  onChange: (s: string) => void;
  onFocus: () => void;
  onBlur: () => void;
}) {
  // Closing the keyboard (e.g. Android's back key) doesn't unfocus the field; do it, so the tab bar returns.
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  useEffect(() => {
    const sub = Keyboard.addListener('keyboardDidHide', () => input.current?.blur());
    return () => sub.remove();
  }, []);
  return (
    <View style={styles.search}>
      <RailIcon name={ICON.search} size={18} color={colors.textMuted} />
      <TextInput
        ref={input}
        value={value}
        onChangeText={onChange}
        onFocus={onFocus}
        onBlur={onBlur}
        placeholder="Search lists or paste a GitHub link"
        placeholderTextColor={colors.textFaint}
        style={styles.searchInput}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="go"
        clearButtonMode="never"
        selectionColor={colors.accent}
        keyboardAppearance="dark"
        onSubmitEditing={() => {
          const ref = parseRepoInput(value);
          if (ref) openRepoFeed(ref);
        }}
        accessibilityLabel="Search lists or paste a GitHub link"
      />
      {value ? (
        <Pressable
          onPress={() => onChange('')}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Clear search"
        >
          <RailIcon name={ICON.clear} size={18} color={colors.textMuted} />
        </Pressable>
      ) : (
        <Pressable
          onPress={() => void pasteLink()}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Paste a GitHub link from the clipboard"
        >
          <RailIcon name={ICON.paste} size={18} color={colors.accent} />
        </Pressable>
      )}
    </View>
  );
}

const TopicRow = memo(function TopicRow({
  list,
  logo,
  followed,
}: {
  list: AwesomeList;
  logo?: string;
  followed: boolean;
}) {
  return (
    // The open target and the follow button are siblings, so screen readers can reach both.
    <View style={styles.row}>
      <Pressable
        onPress={() => openTopic(list)}
        style={({ pressed }) => [styles.rowMain, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel={`${list.title}. ${list.description}`}
      >
        <ChannelAvatar channel={{ ...list, logo: logo ?? list.logo }} size={AVATAR} ringColor={colors.border} />
        <View style={styles.rowText}>
          <View style={styles.rowTitleLine}>
            <Text style={[styles.rowTitle, styles.rowTitleFlex]} numberOfLines={1}>
              {list.title}
            </Text>
            {list.stars != null ? (
              <View style={styles.stars} accessibilityLabel={`${list.stars} stars`}>
                <RailIcon name={ICON.star} size={13} color={colors.textFaint} />
                <Text style={styles.starsText}>{formatStars(list.stars)}</Text>
              </View>
            ) : null}
          </View>
          <Text style={styles.rowSub} numberOfLines={1}>
            {list.description || `${list.owner}/${list.repo}`}
          </Text>
        </View>
      </Pressable>
      <Pressable
        onPress={() => {
          toggleHaptic(toggleFollow(list));
        }}
        hitSlop={8}
        style={({ pressed }) => [styles.follow, followed && styles.followOn, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityState={{ selected: followed }}
        accessibilityLabel={followed ? `Unfollow ${list.title}` : `Follow ${list.title}`}
      >
        <RailIcon
          name={followed ? ICON.following : ICON.follow}
          size={16}
          color={followed ? colors.accent : colors.text}
          bounce={followed}
        />
      </Pressable>
    </View>
  );
});

function LinkCard({ ref_ }: { ref_: RepoRef }) {
  return (
    <Pressable
      onPress={() => openRepoFeed(ref_)}
      style={({ pressed }) => [styles.linkCard, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={`Open github.com/${ref_.owner}/${ref_.repo} as a feed`}
    >
      <View style={styles.linkIcon}>
        <RailIcon name={ICON.link} size={18} color={colors.accent} />
      </View>
      <View style={styles.rowText}>
        <Text style={styles.rowTitle} numberOfLines={1}>
          {`${ref_.owner}/${ref_.repo}`}
        </Text>
        <Text style={styles.rowSub}>Open as a feed</Text>
      </View>
      <RailIcon name={ICON.forward} size={16} color={colors.textMuted} />
    </Pressable>
  );
}

function PillButton({
  label,
  onPress,
  icon,
}: {
  label: string;
  onPress: () => void;
  icon?: (typeof ICON)[keyof typeof ICON];
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.pill, pressed && styles.pressed]}
      accessibilityRole="button"
    >
      {icon ? <RailIcon name={icon} size={16} color={colors.text} /> : null}
      <Text style={styles.pillText}>{label}</Text>
    </Pressable>
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

function Skeleton() {
  return (
    <View style={styles.skeleton} accessibilityLabel="Loading lists">
      {Array.from({ length: 8 }, (_, i) => (
        <View key={i} style={styles.row}>
          <View style={[styles.skelBlock, { width: AVATAR, height: AVATAR, borderRadius: AVATAR / 2 }]} />
          <View style={styles.rowText}>
            <View style={[styles.skelBlock, { width: '45%', height: 14 }]} />
            <View style={[styles.skelBlock, { width: '80%', height: 12, marginTop: 8 }]} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  root: { flex: 1, backgroundColor: colors.background },
  pressed: { opacity: 0.6 },

  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
  },
  titleText: { flex: 1 },
  title: { fontFamily: fonts.mono, fontSize: 34, fontWeight: '800', color: colors.text, letterSpacing: -0.5 },
  roundButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },

  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 16,
    paddingHorizontal: 12,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.surfaceRaised,
  },
  searchInput: { fontFamily: fonts.sans, flex: 1, height: '100%', fontSize: 16, color: colors.text, padding: 0 },

  yourLists: { paddingTop: 4, paddingBottom: 8 },
  inset: { paddingHorizontal: 16 },
  yourListsRow: { paddingHorizontal: 16, paddingTop: 10, gap: 12 },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 8,
    backgroundColor: colors.background,
  },
  sectionLabel: {
    fontFamily: fonts.mono,
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: colors.textMuted,
  },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    height: ROW_HEIGHT,
  },
  rowMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    height: '100%',
  },
  rowText: { flex: 1, minWidth: 0 },
  rowTitle: { fontFamily: fonts.mono, fontSize: 16, fontWeight: '600', color: colors.text },
  rowTitleLine: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rowTitleFlex: { flexShrink: 1 },
  stars: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  starsText: { fontFamily: fonts.mono, fontSize: 12, color: colors.textFaint },
  rowSub: { fontFamily: fonts.sans, fontSize: 14, color: colors.textMuted, marginTop: 2 },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
    marginLeft: 16 + AVATAR + 12,
  },
  follow: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  followOn: { backgroundColor: colors.accentSoft },

  linkCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: 16,
    marginBottom: 8,
    padding: 12,
    borderRadius: 14,
    backgroundColor: colors.accentSoft,
  },
  linkIcon: {
    width: AVATAR,
    height: AVATAR,
    borderRadius: AVATAR / 2,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },

  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 16,
  },
  empty: {
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingTop: 48,
    gap: 8,
  },
  emptyTitle: { fontFamily: fonts.mono, fontSize: 17, fontWeight: '700', color: colors.text, textAlign: 'center' },
  emptyBody: { fontFamily: fonts.sans, fontSize: 15, color: colors.textMuted, textAlign: 'center', marginBottom: 12 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 44,
    paddingHorizontal: 20,
    borderRadius: 22,
    backgroundColor: colors.surfaceRaised,
  },
  pillText: { fontFamily: fonts.mono, fontSize: 15, fontWeight: '600', color: colors.text },

  skeleton: { paddingTop: 8 },
  skelBlock: { backgroundColor: colors.surface, borderRadius: 6 },
});
