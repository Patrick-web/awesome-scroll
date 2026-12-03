import { StyleSheet } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

import { colors } from '@/constants/theme';
import { openLink } from '@/lib/links';
import { parseBridgeMessage, readmeDocument } from '@/lib/readmeHtml';

/** Scrollable, full README. Link taps open the in-app browser. */
export function ReadmeView({ html }: { html: string }) {
  const onMessage = (e: WebViewMessageEvent) => {
    const m = parseBridgeMessage(e.nativeEvent.data);
    if (m?.type === 'link' && /^https?:\/\//i.test(m.url)) openLink(m.url);
  };
  return (
    <WebView<object>
      source={{ html: readmeDocument({ body: html, bridge: true }) }}
      originWhitelist={['about:*', 'data:*']}
      onMessage={onMessage}
      // Only the document itself and in-page anchors; links go through onMessage.
      onShouldStartLoadWithRequest={(r) => r.url.startsWith('about:') || r.url.startsWith('data:')}
      setSupportMultipleWindows={false}
      mediaPlaybackRequiresUserAction
      style={styles.web}
    />
  );
}

const styles = StyleSheet.create({
  web: { flex: 1, backgroundColor: colors.surface },
});
