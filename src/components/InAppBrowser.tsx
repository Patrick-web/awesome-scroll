import { Button, Column, Host, Row, Text } from '@expo/ui';
import * as Linking from 'expo-linking';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView, type WebViewNavigation } from 'react-native-webview';
import type { WebViewProgressEvent } from 'react-native-webview/lib/WebViewTypes';

import { colors } from '@/constants/theme';
import { displayHost, shareItem } from '@/lib/links';

type Props = { url: string; title?: string; onClose: () => void };

/**
 * In-app browser (iOS/Android). Toolbar: close, page title and host, back,
 * reload, share, and "Open in browser" to hand off to the system browser.
 */
export function InAppBrowser({ url, title, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const web = useRef<WebView<object>>(null);
  const [nav, setNav] = useState({ url, title: title ?? '', canGoBack: false });
  const [progress, setProgress] = useState(0);

  const onNavigationStateChange = (s: WebViewNavigation) =>
    setNav({ url: s.url, title: s.title || nav.title, canGoBack: s.canGoBack });

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <Host matchContents={{ vertical: true }} style={styles.toolbar} colorScheme="dark" seedColor={colors.accent}>
        <Column spacing={6}>
          <Row alignment="center" spacing={4}>
            <Button label="✕" variant="text" onPress={onClose} />
            <Column spacing={0}>
              <Text numberOfLines={1} textStyle={{ fontSize: 15, fontWeight: '700', color: colors.text }}>
                {nav.title || displayHost(nav.url)}
              </Text>
              <Text numberOfLines={1} textStyle={{ fontSize: 12, color: colors.textMuted }}>
                {displayHost(nav.url)}
              </Text>
            </Column>
          </Row>
          <Row alignment="center" spacing={6}>
            <Button label="‹ Back" variant="text" disabled={!nav.canGoBack} onPress={() => web.current?.goBack()} />
            <Button label="⟳ Reload" variant="text" onPress={() => web.current?.reload()} />
            <Button
              label="Share"
              variant="text"
              onPress={() => void shareItem({ name: nav.title || displayHost(nav.url), url: nav.url, description: '' })}
            />
            <Button label="↗ Open in browser" variant="outlined" onPress={() => void Linking.openURL(nav.url)} />
          </Row>
        </Column>
      </Host>
      <View style={styles.progressTrack}>
        {progress < 1 && <View style={[styles.progressBar, { width: `${Math.max(progress, 0.05) * 100}%` }]} />}
      </View>
      <WebView<object>
        ref={web}
        source={{ uri: url }}
        style={styles.web}
        onNavigationStateChange={onNavigationStateChange}
        onLoadProgress={(e: WebViewProgressEvent) => setProgress(e.nativeEvent.progress)}
        allowsBackForwardNavigationGestures
        pullToRefreshEnabled
        forceDarkOn
        setSupportMultipleWindows={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  toolbar: { width: '100%', paddingHorizontal: 8, paddingBottom: 8 },
  progressTrack: { height: 2, backgroundColor: colors.surface },
  progressBar: { height: 2, backgroundColor: colors.accent },
  web: { flex: 1, backgroundColor: colors.background },
});
