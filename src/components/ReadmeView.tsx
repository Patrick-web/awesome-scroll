import { StyleSheet } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

import { colors } from '@/constants/theme';
import { openLink } from '@/lib/links';
import { parseBridgeMessage, readmeDocument } from '@/lib/readmeHtml';
import { README_ORIGINS, readmeOnlyNavigation } from '@/lib/readmeNavigation';

/** Scrollable, full README. Link taps open the in-app browser. */
export function ReadmeView({ html }: { html: string }) {
  const onMessage = (e: WebViewMessageEvent) => {
    const m = parseBridgeMessage(e.nativeEvent.data);
    if (m?.type === 'link' && /^https?:\/\//i.test(m.url)) openLink(m.url);
  };
  return (
    <WebView<object>
      source={{ html: readmeDocument({ body: html, bridge: true }) }}
      originWhitelist={README_ORIGINS}
      onMessage={onMessage}
      // Only the document itself and in-page anchors; links go through onMessage.
      onShouldStartLoadWithRequest={readmeOnlyNavigation}
      setSupportMultipleWindows={false}
      mediaPlaybackRequiresUserAction
      style={styles.web}
    />
  );
}

const styles = StyleSheet.create({
  web: { flex: 1, backgroundColor: colors.surface },
});
