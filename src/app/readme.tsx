import { Button, Column, Host, Text } from '@expo/ui';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ReadmeView } from '@/components/ReadmeView';
import { ICON, IconButton, SheetHeader } from '@/components/SheetHeader';
import { colors, fonts } from '@/constants/theme';
import { repoUrl } from '@/lib/github';
import { toggleHaptic } from '@/lib/haptics';
import { expandedItem, openLink, shareItem } from '@/lib/links';
import { getReadme } from '@/lib/readmeCache';
import { readmeToHtml } from '@/lib/readmeHtml';
import { toggleSaved, useStore } from '@/lib/store';

/** Full-screen README reader: /readme?owner=…&repo=…[&id=<feed item id>] */
export default function ReadmeScreen() {
  const { owner, repo, id } = useLocalSearchParams<{ owner: string; repo: string; id?: string }>();
  const insets = useSafeAreaInsets();
  const { saved } = useStore();
  const [state, setState] = useState<{ html?: string; error?: string }>({});

  const item = expandedItem(id);
  const isSaved = item ? saved.some((s) => s.id === item.id) : false;
  const ref = owner && repo ? { owner, repo } : null;
  const url = ref ? repoUrl(ref) : '';

  useEffect(() => {
    if (!owner || !repo) return;
    let live = true;
    // The preview already fetched the text; parsing the full README can take a
    // moment on long ones, so let the screen transition start first.
    const t = setTimeout(() => {
      getReadme({ owner, repo }).then(
        (md) => live && setState({ html: readmeToHtml(md, { owner, repo }) }),
        (e: unknown) => live && setState({ error: e instanceof Error ? e.message : 'Could not load the README.' }),
      );
    }, 0);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [owner, repo]);

  if (!ref) return <Redirect href="/" />;
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  // iOS shows this as a sheet that already starts below the status bar; Android
  // shows a full screen, which needs the inset.
  const top = Platform.OS === 'ios' ? 0 : insets.top;

  return (
    <View style={[styles.root, { paddingTop: top }]}>
      {Platform.OS === 'ios' ? <View style={styles.grabber} /> : null}
      <SheetHeader title={item?.name ?? repo} subtitle={`github.com/${owner}/${repo}`} onClose={close}>
        {item ? (
          <IconButton
            icon={isSaved ? ICON.saved : ICON.save}
            label={isSaved ? 'Unsave' : 'Save'}
            color={isSaved ? colors.accent : colors.text}
            bounce={isSaved}
            onPress={() => {
              toggleHaptic(toggleSaved(item));
            }}
          />
        ) : null}
        <IconButton
          icon={ICON.share}
          label="Share"
          onPress={() => void shareItem(item ?? { name: `${owner}/${repo}`, url, description: '' })}
        />
        <IconButton icon={ICON.github} label="Open on GitHub" onPress={() => openLink(url, item?.name)} />
      </SheetHeader>
      <View style={[styles.body, { paddingBottom: insets.bottom }]}>
        {state.html != null ? (
          <ReadmeView html={state.html} />
        ) : (
          <View style={styles.center}>
            {state.error ? (
              <Host matchContents colorScheme="dark" seedColor={colors.accent}>
                <Column spacing={12} alignment="center">
                  <Text textStyle={{ fontFamily: fonts.sans, fontSize: 16, color: colors.text, textAlign: 'center' }}>
                    {state.error}
                  </Text>
                  <Button label="Open on GitHub" onPress={() => openLink(url, item?.name)} />
                </Column>
              </Host>
            ) : (
              <ActivityIndicator color={colors.accent} />
            )}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  grabber: {
    alignSelf: 'center',
    width: 36,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.border,
    marginTop: 6,
    marginBottom: 2,
  },
  body: { flex: 1, backgroundColor: colors.surface },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
});
