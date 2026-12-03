import { Button, Column, Host, List, ListItem, Picker, Row, Text, TextInput } from '@expo/ui';
import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/constants/theme';
import { useIndex } from '@/hooks/useIndex';
import { pickRandom } from '@/lib/feed';
import { parseRepoInput } from '@/lib/github';
import { openRepoFeed } from '@/lib/links';
import { useStore } from '@/lib/store';
import type { AwesomeList, RepoRef } from '@/lib/types';

const ALL = '__all__';

function openTopic(list: AwesomeList) {
  router.push({ pathname: '/topic/[owner]/[repo]', params: { owner: list.owner, repo: list.repo } });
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
  if (ref) openRepoFeed(ref);
  else Alert.alert('No GitHub repo link on the clipboard', 'Copy a link to an awesome list, like github.com/vinta/awesome-python.');
}

type TopicRow =
  | { kind: 'link'; ref: RepoRef }
  | { kind: 'pasted'; list: AwesomeList }
  | { kind: 'index'; list: AwesomeList };

const rowKey = (r: TopicRow) => (r.kind === 'link' ? `link:${r.ref.owner}/${r.ref.repo}` : `${r.kind}:${r.list.key}`);

/**
 * Browse and search every awesome list in the index, grouped by category. A
 * pasted GitHub link (in the search field or from the clipboard) opens any
 * repo as a feed, and recently pasted lists are listed first.
 */
export default function TopicsScreen() {
  const insets = useSafeAreaInsets();
  const { lists, error, retry } = useIndex();
  const { pasted } = useStore();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>(ALL);
  const deferredQuery = useDeferredValue(query);

  const categories = useMemo(() => [...new Set(lists?.map((l) => l.category))], [lists]);

  const filtered = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    return (lists ?? []).filter(
      (l) =>
        (category === ALL || l.category === category) &&
        (!q || l.title.toLowerCase().includes(q) || l.description.toLowerCase().includes(q) || l.key.includes(q)),
    );
  }, [lists, category, deferredQuery]);

  // A typed or pasted URL / owner/repo gets an "open as feed" row on top.
  const linkRef = useMemo(() => (/[/.]/.test(deferredQuery) ? parseRepoInput(deferredQuery) : null), [deferredQuery]);

  const rows = useMemo<TopicRow[]>(() => {
    const q = deferredQuery.trim().toLowerCase();
    const recent = category === ALL ? pasted.filter((l) => !q || l.key.includes(q) || l.title.toLowerCase().includes(q)) : [];
    return [
      ...(linkRef ? [{ kind: 'link', ref: linkRef } as const] : []),
      ...recent.map((list) => ({ kind: 'pasted', list }) as const),
      ...filtered.map((list) => ({ kind: 'index', list }) as const),
    ];
  }, [linkRef, pasted, filtered, category, deferredQuery]);

  const renderRow = useCallback(({ item }: { item: TopicRow }) => {
    if (item.kind === 'link') {
      return (
        <ListItem onPress={() => openRepoFeed(item.ref)} supportingText="Open this repo as a feed">
          <Text textStyle={{ fontSize: 16, fontWeight: '700', color: colors.accent }}>
            {`🔗 github.com/${item.ref.owner}/${item.ref.repo}`}
          </Text>
        </ListItem>
      );
    }
    const { list } = item;
    const sub = list.description || `${list.owner}/${list.repo}`;
    return (
      <ListItem onPress={() => openTopic(list)} supportingText={item.kind === 'pasted' ? `Pasted · ${list.owner}/${list.repo}` : sub}>
        <Text textStyle={{ fontSize: 16, fontWeight: '600', color: colors.text }}>{list.title}</Text>
      </ListItem>
    );
  }, []);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <Host matchContents={{ vertical: true }} style={styles.headerHost} colorScheme="dark" seedColor={colors.accent}>
        <Column spacing={12}>
          <Row alignment="center" spacing={8}>
            <Text textStyle={{ fontSize: 30, fontWeight: '800', color: colors.text }}>Topics</Text>
            <Text textStyle={{ fontSize: 15, color: colors.textFaint }}>
              {lists ? `${filtered.length} lists` : ''}
            </Text>
          </Row>
          <TextInput
            placeholder="Search lists, or paste a GitHub link"
            onChangeText={setQuery}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="go"
            onSubmitEditing={() => {
              const ref = parseRepoInput(query);
              if (ref) openRepoFeed(ref);
            }}
          />
          <Row alignment="center" spacing={8}>
            <Picker selectedValue={category} onValueChange={setCategory} accessibilityLabel="Category">
              <Picker.Item label="All categories" value={ALL} />
              {categories.map((c) => (
                <Picker.Item key={c} label={c} value={c} />
              ))}
            </Picker>
            <Button
              label="🎲 Random"
              variant="outlined"
              disabled={!filtered.length}
              onPress={() => {
                const [pick] = pickRandom(filtered, 1);
                if (pick) openTopic(pick);
              }}
            />
            <Button label="📋 Paste link" variant="outlined" onPress={() => void pasteLink()} />
          </Row>
        </Column>
      </Host>

      {!lists ? (
        <View style={styles.center}>
          {error ? (
            <Host matchContents colorScheme="dark" seedColor={colors.accent}>
              <Column spacing={12} alignment="center">
                <Text textStyle={{ color: colors.text, textAlign: 'center' }}>{error}</Text>
                <Button label="Try again" onPress={retry} />
              </Column>
            </Host>
          ) : (
            <ActivityIndicator size="large" color={colors.accent} />
          )}
        </View>
      ) : (
        <Host style={styles.listHost} colorScheme="dark" seedColor={colors.accent}>
          <List>
            <List.ForEach data={rows} keyExtractor={rowKey} estimatedItemSize={72}>
              {renderRow}
            </List.ForEach>
          </List>
        </Host>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  headerHost: { width: '100%', paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12 },
  listHost: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
});
