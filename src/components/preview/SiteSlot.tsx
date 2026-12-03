import { memo, useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';

import { colors, hexColors } from '@/constants/theme';
import { useStore } from '@/lib/store';

/**
 * Empty page used to unload a site. Not `{ uri: 'about:blank' }`: on iOS,
 * react-native-webview passes non-http(s) URIs to WKWebView.loadFileURL, which
 * throws "about:blank is not a file URL" and crashes the app.
 */
const BLANK = { html: `<html><body style="background:${hexColors.surface}"></body></html>` };

type Props = {
  /** Site to show, or null to unload (an empty page stops its scripts and media). */
  url: string | null;
  onReady: () => void;
  /** Space kept clear at the top (status bar, header), so the page starts below it. */
  padTop?: number;
};

/**
 * One long-lived, non-interactive WebView for the settled card's website.
 * Never preloads: it only gets a URL once the card is current, and drops the
 * page as soon as you move on.
 */
export const SiteSlot = memo(function SiteSlot({ url, onReady, padTop = 0 }: Props) {
  const { forceDark } = useStore();
  const onReadyRef = useRef(onReady);
  useEffect(() => {
    onReadyRef.current = onReady;
  });

  return (
    <View style={[styles.root, { paddingTop: padTop }]}>
      <WebView<object>
        source={url ? { uri: url } : BLANK}
        onLoadProgress={(e) => {
          // Show the page once it has meaningful content rather than waiting
          // for every tracker and font to finish.
          if (url && /^https?:/i.test(e.nativeEvent.url) && e.nativeEvent.progress >= 0.7) onReadyRef.current();
        }}
        // Redirects within the web are fine; app-store / intent:// hand-offs are not.
        onShouldStartLoadWithRequest={(r) => /^(https?|about|data):/i.test(r.url)}
        scrollEnabled={false}
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
        overScrollMode="never"
        // Settings > Force dark mode (Android only; iOS has no equivalent).
        forceDarkOn={forceDark}
        setSupportMultipleWindows={false}
        mediaPlaybackRequiresUserAction
        allowsInlineMediaPlayback={false}
        style={styles.web}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  web: { flex: 1, backgroundColor: hexColors.surface },
});
