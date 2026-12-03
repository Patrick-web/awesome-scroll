import { memo, useEffect, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

import { colors } from '@/constants/theme';
import { parseBridgeMessage, readmeDocument, setContentScript } from '@/lib/readmeHtml';
import { README_ORIGINS, readmeOnlyNavigation } from '@/lib/readmeNavigation';

/** Loaded once per slot; README content is swapped in with injected JS. */
const SHELL = { html: readmeDocument({ preview: true, bridge: true }) };

type Props = {
  /** Rendered README HTML for the item this slot currently shows, or null for none. */
  html: string | null;
  /** Called once `html` has been painted. */
  onReady: () => void;
  /** Top padding (pt) for the README, so it starts below the status bar and header. */
  padTop: number;
};

/**
 * One long-lived, non-interactive WebView that shows a README preview. The
 * native view is created once; changing `html` swaps the page content in place
 * (no navigation), so moving the slot to another card costs one DOM update.
 */
export const ReadmeSlot = memo(function ReadmeSlot({ html, onReady, padTop }: Props) {
  const web = useRef<WebView<object>>(null);
  const [shellReady, setShellReady] = useState(false);
  const token = useRef(0);
  const onReadyRef = useRef(onReady);
  useEffect(() => {
    onReadyRef.current = onReady;
  });

  useEffect(() => {
    if (shellReady) web.current?.injectJavaScript(`document.body.style.paddingTop = '${Math.round(padTop + 16)}px'; true;`);
  }, [shellReady, padTop]);

  useEffect(() => {
    if (!shellReady || html == null) return;
    token.current += 1;
    web.current?.injectJavaScript(setContentScript(html, token.current));
  }, [html, shellReady]);

  const onMessage = (e: WebViewMessageEvent) => {
    const m = parseBridgeMessage(e.nativeEvent.data);
    if (m?.type === 'shell') setShellReady(true);
    else if (m?.type === 'ready' && m.token === token.current) onReadyRef.current();
  };

  return (
    <WebView<object>
      ref={web}
      source={SHELL}
      originWhitelist={README_ORIGINS}
      onMessage={onMessage}
      // A reload (e.g. the OS killed the web content process) re-sends `shell`.
      onContentProcessDidTerminate={() => {
        setShellReady(false);
        web.current?.reload();
      }}
      onRenderProcessGone={() => {
        setShellReady(false);
        web.current?.reload();
      }}
      // Only the document itself and in-page anchors; links go through onMessage.
      onShouldStartLoadWithRequest={readmeOnlyNavigation}
      scrollEnabled={false}
      showsVerticalScrollIndicator={false}
      showsHorizontalScrollIndicator={false}
      overScrollMode="never"
      setSupportMultipleWindows={false}
      mediaPlaybackRequiresUserAction
      style={styles.web}
    />
  );
});

const styles = StyleSheet.create({
  web: { flex: 1, backgroundColor: colors.surface },
});
