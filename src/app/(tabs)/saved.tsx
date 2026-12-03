import { Button, Column, Host, List, ListItem, Row, Text } from '@expo/ui';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/constants/theme';
import { openLink } from '@/lib/links';
import { clearCache } from '@/lib/storage';
import { clearSeen, getSeen, removeSaved, useStore } from '@/lib/store';
import type { FeedItem } from '@/lib/types';

/** Saved items, newest first, plus history and cache controls. */
export default function SavedScreen() {
  const insets = useSafeAreaInsets();
  const { saved } = useStore();
  const [notice, setNotice] = useState('');

  const flash = (text: string) => {
    setNotice(text);
    setTimeout(() => setNotice(''), 2500);
  };

  const renderRow = useCallback(
    ({ item }: { item: FeedItem }) => (
      <ListItem
        onPress={() => openLink(item.url, item.name)}
        supportingText={[item.description, `from ${item.list.title}`].filter(Boolean).join('\n')}
        trailing={<Button label="Remove" variant="text" onPress={() => removeSaved(item.id)} />}
      >
        <Text textStyle={{ fontSize: 16, fontWeight: '600', color: colors.text }}>{item.name}</Text>
      </ListItem>
    ),
    [],
  );

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <Host matchContents={{ vertical: true }} style={styles.headerHost} colorScheme="dark" seedColor={colors.accent}>
        <Column spacing={10}>
          <Row alignment="center" spacing={8}>
            <Text textStyle={{ fontSize: 30, fontWeight: '800', color: colors.text }}>Saved</Text>
            <Text textStyle={{ fontSize: 15, color: colors.textFaint }}>{`${saved.length}`}</Text>
          </Row>
          <Row alignment="center" spacing={8}>
            <Button
              label="Reset seen history"
              variant="outlined"
              onPress={() => {
                const count = getSeen().size;
                clearSeen();
                flash(`Forgot ${count} seen items. They can show up again.`);
              }}
            />
            <Button
              label="Clear cache"
              variant="text"
              onPress={() => {
                void clearCache().then(() => flash('Cached lists cleared. They reload on next open.'));
              }}
            />
          </Row>
          {notice ? <Text textStyle={{ fontSize: 13, color: colors.textMuted }}>{notice}</Text> : null}
        </Column>
      </Host>

      {saved.length === 0 ? (
        <View style={styles.center}>
          <Host matchContents colorScheme="dark">
            <Column spacing={8} alignment="center">
              <Text textStyle={{ fontSize: 48 }}>♡</Text>
              <Text textStyle={{ fontSize: 16, color: colors.textMuted, textAlign: 'center' }}>
                Double-tap a card or press Save to keep it here.
              </Text>
            </Column>
          </Host>
        </View>
      ) : (
        <Host style={styles.listHost} colorScheme="dark" seedColor={colors.accent}>
          <List>
            <List.ForEach data={saved} keyExtractor={(i) => i.id} estimatedItemSize={88}>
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
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
});
