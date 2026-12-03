import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { Platform, Share } from 'react-native';

import type { FeedItem, RepoRef } from './types';

/**
 * Open a link. On iOS/Android this pushes the in-app browser screen. On web it
 * opens a new tab, since most sites refuse to be embedded in another page.
 */
export function openLink(url: string, title?: string) {
  if (Platform.OS === 'web') {
    window.open(url, '_blank', 'noopener,noreferrer');
    return;
  }
  router.push({ pathname: '/browser', params: { url, title: title ?? '' } });
}

/** Open a repo's README as a swipeable list feed (works for lists outside the index). */
export function openRepoFeed({ owner, repo }: RepoRef) {
  router.push({ pathname: '/topic/[owner]/[repo]', params: { owner, repo } });
}

/** Items opened with `expand()`, so the README screen can offer Save. */
const expanded = new Map<string, FeedItem>();

export function expandedItem(id: string | undefined): FeedItem | undefined {
  return id ? expanded.get(id) : undefined;
}

/**
 * Open a card full screen: GitHub repos open the README reader (already
 * fetched for the preview, so it's instant); other links open the browser.
 */
export function expand(item: FeedItem) {
  if (!item.github) {
    openLink(item.url, item.name);
    return;
  }
  expanded.set(item.id, item);
  if (expanded.size > 20) expanded.delete(expanded.keys().next().value!);
  router.push({
    pathname: '/readme',
    params: { owner: item.github.owner, repo: item.github.repo, id: item.id },
  });
}

export async function shareItem(item: Pick<FeedItem, 'name' | 'url' | 'description'>) {
  const message = item.description ? `${item.name}: ${item.description}\n${item.url}` : `${item.name}\n${item.url}`;
  try {
    if (Platform.OS === 'web') {
      if (navigator.share) await navigator.share({ title: item.name, text: message, url: item.url });
      else await navigator.clipboard?.writeText(item.url);
      return;
    }
    await Share.share({ message, url: item.url, title: item.name });
  } catch {
    // User cancelled the share sheet.
  }
}

/** Light haptic tap on iOS/Android; no-op on web. */
export function tapFeedback() {
  if (Platform.OS !== 'web') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

/** "github.com/owner/repo" or "example.com" for display. */
export function displayHost(url: string): string {
  const m = /^https?:\/\/(?:www\.)?([^/?#]+)(\/[^?#]*)?/i.exec(url);
  if (!m) return url;
  const host = m[1];
  if (host === 'github.com' && m[2]) return `github.com${m[2].split('/').slice(0, 3).join('/')}`;
  return host;
}
