import * as Linking from 'expo-linking';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView, type WebViewNavigation } from 'react-native-webview';
import type { WebViewProgressEvent } from 'react-native-webview/lib/WebViewTypes';

import { colors } from '@/constants/theme';
import { useStore } from '@/lib/store';
import { displayHost, shareItem } from '@/lib/links';

import { ICON, IconButton, SheetHeader } from './SheetHeader';

type Props = { url: string; title?: string; onClose: () => void };

/**
 * In-app browser (iOS/Android). Header with close, page title and host; a
 * Safari-style toolbar at the bottom (back, forward, reload, share, open in
 * the system browser), where thumbs reach.
 */
export function InAppBrowser({ url, title, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const { forceDark } = useStore();
  const web = useRef<WebView<object>>(null);
  const [nav, setNav] = useState({ url, title: title ?? '', canGoBack: false, canGoForward: false });
  const [progress, setProgress] = useState(0);

  const onNavigationStateChange = (s: WebViewNavigation) =>
    setNav((n) => ({ url: s.url, title: s.title || n.title, canGoBack: s.canGoBack, canGoForward: s.canGoForward }));

  const host = displayHost(nav.url);
  const share = () => void shareItem({ name: nav.title || host, url: nav.url, description: '' });

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <SheetHeader title={nav.title || host} subtitle={host} onClose={onClose} />
      <View style={styles.progressTrack}>
        {progress < 1 && <View style={[styles.progressBar, { width: `${Math.max(progress, 0.05) * 100}%` }]} />}
      </View>
      <WebView<object>
        ref={web}
        source={{ uri: url }}
        // Settings > Force dark mode (Android only).
        forceDarkOn={forceDark}
        style={styles.web}
        onNavigationStateChange={onNavigationStateChange}
        onLoadProgress={(e: WebViewProgressEvent) => setProgress(e.nativeEvent.progress)}
        allowsBackForwardNavigationGestures
        pullToRefreshEnabled
        setSupportMultipleWindows={false}
      />
      <View style={[styles.toolbar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
        <IconButton icon={ICON.back} label="Back" disabled={!nav.canGoBack} onPress={() => web.current?.goBack()} />
        <IconButton
          icon={ICON.forward}
          label="Forward"
          disabled={!nav.canGoForward}
          onPress={() => web.current?.goForward()}
        />
        <IconButton icon={ICON.reload} label="Reload" onPress={() => web.current?.reload()} />
        <IconButton icon={ICON.share} label="Share" onPress={share} />
        <IconButton icon={ICON.browser} label="Open in browser" onPress={() => void Linking.openURL(nav.url)} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  progressTrack: { height: 2, backgroundColor: colors.surface },
  progressBar: { height: 2, backgroundColor: colors.accent },
  web: { flex: 1, backgroundColor: colors.background },
  toolbar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 4,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
  },
});
