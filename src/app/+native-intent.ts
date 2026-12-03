import { getShareExtensionKey } from 'expo-share-intent';

/**
 * The iOS share extension reopens the app with `awesomescroll://dataUrl=<key>…`.
 * That isn't a route, so send it home; `ShareIntentHandler` (root layout) reads
 * the shared link and opens the feed.
 */
export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  try {
    if (path.includes(`dataUrl=${getShareExtensionKey()}`)) return '/';
    return path;
  } catch {
    return '/';
  }
}
