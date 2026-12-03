import type { ShouldStartLoadRequest } from 'react-native-webview/lib/WebViewTypes';

/**
 * `onShouldStartLoadWithRequest` for README WebViews. The document is loaded
 * from an HTML string, so its URL is `about:blank`; allow only that (and
 * in-page `#anchors` on it). Everything else, including `data:` documents and
 * other `about:` pages, is refused. Link taps reach the app through the
 * bridge's `link` message instead.
 */
export function readmeOnlyNavigation(r: ShouldStartLoadRequest): boolean {
  return r.url.split('#')[0] === 'about:blank';
}

/** `originWhitelist` for README WebViews. */
export const README_ORIGINS = ['about:blank'];
