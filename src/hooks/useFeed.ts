import { useCallback, useEffect, useRef, useState } from 'react';

import { mixSurpriseBatch, orderTopicFeed, pickSurpriseLists } from '@/lib/feed';
import { loadList } from '@/lib/lists';
import { getSeen, hydrate } from '@/lib/store';
import type { AwesomeList, FeedItem } from '@/lib/types';

export type FeedSource =
  | { kind: 'topic'; list: AwesomeList }
  | { kind: 'surprise'; lists: AwesomeList[] }
  /** Every entry of the followed lists, mixed, unseen first. */
  | { kind: 'following'; lists: AwesomeList[] };

type FeedState = {
  items: FeedItem[];
  loading: boolean;
  error?: string;
};

/** Load more when fewer than this many cards are left below the current one. */
export const PREFETCH_THRESHOLD = 4;

/** Keep the last N lists out of the next surprise batches. */
const RECENT_LISTS = 24;

const message = (err: unknown) => (err instanceof Error ? err.message : String(err));

/**
 * Items for a feed. A topic feed is one list, shuffled with unseen items
 * first. A surprise feed is endless: each `loadMore` pulls a few random items
 * from a few random lists.
 */
export function useFeed(source: FeedSource | undefined) {
  const [state, setState] = useState<FeedState>({ items: [], loading: true });
  const [reloads, setReloads] = useState(0);
  const busy = useRef(false);
  const recentLists = useRef<string[]>([]);
  const shownIds = useRef(new Set<string>());
  /** Bumped on every (re)start so results from a previous source are dropped. */
  const generation = useRef(0);
  const sourceRef = useRef(source);

  // The source object changes identity on every render; this key doesn't.
  const sourceKey = !source
    ? ''
    : source.kind === 'topic'
      ? `topic:${source.list.key}`
      : source.kind === 'following'
        ? `following:${source.lists.map((l) => l.key).sort().join(',')}`
        : 'surprise';

  /** Append one surprise batch. Returns false if the feed was restarted meanwhile. */
  const appendSurpriseBatch = useCallback(async (lists: AwesomeList[], gen: number) => {
    // A dead or renamed list just yields nothing; try a few rounds before giving up.
    for (let round = 0; round < 3; round++) {
      const picked = pickSurpriseLists(lists, new Set(recentLists.current));
      recentLists.current = [...recentLists.current, ...picked.map((l) => l.key)].slice(-RECENT_LISTS);
      const results = await Promise.allSettled(picked.map(loadList));
      if (gen !== generation.current) return;
      const perList = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
      const batch = mixSurpriseBatch(perList, getSeen(), shownIds.current);
      if (batch.length > 0) {
        batch.forEach((i) => shownIds.current.add(i.id));
        setState((s) => ({ items: [...s.items, ...batch], loading: false }));
        return;
      }
    }
    throw new Error("Couldn't load any lists. Check your connection.");
  }, []);

  useEffect(() => {
    sourceRef.current = source;
    if (!source) return;
    const gen = ++generation.current;
    busy.current = true;
    shownIds.current = new Set();

    (async () => {
      try {
        await hydrate();
        if (gen !== generation.current) return;
        setState({ items: [], loading: true });
        if (source.kind === 'topic') {
          const items = orderTopicFeed(await loadList(source.list), getSeen());
          if (gen !== generation.current) return;
          setState({ items, loading: false, error: items.length ? undefined : "No entries found. This repo may not be an awesome-style list." });
        } else if (source.kind === 'following') {
          const results = await Promise.allSettled(source.lists.map(loadList));
          if (gen !== generation.current) return;
          // The same project can appear in several followed lists; show it once.
          const byUrl = new Map<string, FeedItem>();
          for (const r of results) if (r.status === 'fulfilled') for (const i of r.value) if (!byUrl.has(i.url)) byUrl.set(i.url, i);
          const items = orderTopicFeed([...byUrl.values()], getSeen());
          const failed = results.every((r) => r.status === 'rejected');
          setState({
            items,
            loading: false,
            error: items.length ? undefined : failed ? "Couldn't load your followed lists. Check your connection." : 'Nothing to show yet.',
          });
        } else {
          await appendSurpriseBatch(source.lists, gen);
        }
      } catch (err) {
        if (gen === generation.current) setState({ items: [], loading: false, error: message(err) });
      } finally {
        if (gen === generation.current) busy.current = false;
      }
    })();
    // Restart only when the source identity (sourceKey) changes or on refresh.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceKey, reloads, appendSurpriseBatch]);

  /** Fetch the next surprise batch. Topic feeds are already complete. */
  const loadMore = useCallback(async () => {
    const current = sourceRef.current;
    if (current?.kind !== 'surprise' || busy.current) return;
    const gen = generation.current;
    busy.current = true;
    setState((s) => ({ ...s, loading: true }));
    try {
      await appendSurpriseBatch(current.lists, gen);
    } catch {
      // Keep what's already shown; the next scroll retries.
      if (gen === generation.current) setState((s) => ({ ...s, loading: false }));
    } finally {
      if (gen === generation.current) busy.current = false;
    }
  }, [appendSurpriseBatch]);

  const refresh = useCallback(() => setReloads((n) => n + 1), []);

  return { ...state, loadMore, refresh };
}
