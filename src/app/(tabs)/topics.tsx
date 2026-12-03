import { Button, Column, Host, List, ListItem, Picker, Row, Text, TextInput } from '@expo/ui';
import { router } from 'expo-router';
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/constants/theme';
import { useIndex } from '@/hooks/useIndex';
import { pickRandom } from '@/lib/feed';
import type { AwesomeList } from '@/lib/types';

const ALL = '__all__';

function openTopic(list: AwesomeList) {
  router.push({ pathname: '/topic/[owner]/[repo]', params: { owner: list.owner, repo: list.repo } });
}

/** Browse and search every awesome list in the index, grouped by category. */
export default function TopicsScreen() {
  const insets = useSafeAreaInsets();
  const { lists, error, retry } = useIndex();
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

  const renderRow = useCallback(
    ({ item }: { item: AwesomeList }) => (
      <ListItem onPress={() => openTopic(item)} supportingText={item.description || `${item.owner}/${item.repo}`}>
        <Text textStyle={{ fontSize: 16, fontWeight: '600', color: colors.text }}>{item.title}</Text>
      </ListItem>
    ),
    [],
  );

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
          <TextInput placeholder="Search lists: react, rust, security…" onChangeText={setQuery} />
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
            <List.ForEach data={filtered} keyExtractor={(l) => l.key} estimatedItemSize={72}>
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
