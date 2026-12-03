import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { previewImageUrl } from './github';
import { cached } from './storage';
import type { FeedItem } from './types';
import { originOf, parseLinkPreview, type LinkPreview } from './linkMeta';

export type { LinkPreview };

const WEEK = 7 * 24 * 60 * 60 * 1000;
const TIMEOUT_MS = 8000;
/** Meta tags live in <head>; don't read whole pages. */
const MAX_HTML = 200_000;

async function load(url: string): Promise<LinkPreview> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'text/html' } });
    if (!res.ok || !(res.headers.get('content-type') ?? '').includes('html'))
      return { icon: `${originOf(url)}/favicon.ico` };
    return parseLinkPreview((await res.text()).slice(0, MAX_HTML), res.url || url);
  } finally {
    clearTimeout(t);
  }
}

const memory = new Map<string, LinkPreview>();

/**
 * A saved item's link preview. GitHub repos use GitHub's social card; other
 * links are fetched once and cached for a week. On web, cross-origin pages
 * can't be read, so they keep the placeholder.
 */
export function useLinkPreview(item: FeedItem): LinkPreview | undefined {
  const github = item.github;
  const [preview, setPreview] = useState<LinkPreview | undefined>(() =>
    github ? { image: previewImageUrl(github) } : memory.get(item.url),
  );
  useEffect(() => {
    if (github || memory.has(item.url) || Platform.OS === 'web') return;
    let live = true;
    cached(`og:${item.url}`, WEEK, () => load(item.url)).then(
      (p) => {
        memory.set(item.url, p);
        if (live) setPreview(p);
      },
      () => {
        const p = { icon: `${originOf(item.url)}/favicon.ico` };
        memory.set(item.url, p);
        if (live) setPreview(p);
      },
    );
    return () => {
      live = false;
    };
  }, [github, item.url]);
  return preview;
}
