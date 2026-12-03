import { useCallback, useEffect, useRef, useState } from 'react';

import { mixSurpriseBatch, orderTopicFeed, pickSurpriseLists } from '@/lib/feed';
import { loadList } from '@/lib/lists';
import { getSeen, hydrate } from '@/lib/store';
import type { AwesomeList, FeedItem } from '@/lib/types';

export type FeedSource =
  | { kind: 'topic'; list: AwesomeList }
  | { kind: 'surprise'; lists: AwesomeList[] };

type FeedState = {
  items: FeedItem[];
  loading: boolean;
  error?: string;
};

/** Load more when fewer than this many cards are left below the current one. */
export const PREFETCH_THRESHOLD = 4;

/** Keep the last N lists out of the next surprise batches. */
const RECENT_LISTS = 24;

/**
 * Items for a feed. A topic feed is one list, shuffled with unseen items
 * first. A surprise feed is endless: each `loadMore` pulls a few random items
 * from a few random lists.
 */
export function useFeed(source: FeedSource | undefined) {
  const [state, setState] = useState<FeedState>({ items: [], loading: true });
  const busy = useRef(false);
  const recentLists = useRef<string[]>([]);
  const shownIds = useRef(new Set<string>());
  const generation = useRef(0);

  const sourceKey = !source ? '' : source.kind === 'topic' ? `topic:${source.list.key}` : 'surprise';

  const loadSurpriseBatch = useCallback(
    async (lists: AwesomeList[], gen: number) => {
      // A dead or renamed list just yields nothing; try a few rounds before giving up.
      for (let round = 0; round < 3; round++) {
        const picked = pickSurpriseLists(lists, new Set(recentLists.current));
        recentLists.current = [...recentLists.current, ...picked.map((l) => l.key)].slice(-RECENT_LISTS);
        const results = await Promise.allSettled(picked.map(loadList));
        const perList = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
        const batch = mixSurpriseBatch(perList, getSeen(), shownIds.current);
        if (gen !== generation.current) return;
        if (batch.length > 0) {
          batch.forEach((i) => shownIds.current.add(i.id));
          setState((s) => ({ items: [...s.items, ...batch], loading: false }));
          return;
        }
      }
      throw new Error("Couldn't load any lists. Check your connection.");
    },
    [],
  );

  const start = useCallback(async () => {
    if (!source) return;
    const gen = ++generation.current;
    busy.current = true;
    shownIds.current = new Set();
    setState({ items: [], loading: true });
    try {
      await hydrate();
      if (source.kind === 'topic') {
        const items = orderTopicFeed(await loadList(source.list), getSeen());
        if (gen !== generation.current) return;
        setState({ items, loading: false, error: items.length ? undefined : 'This list has no entries we could read.' });
      } else {
        await loadSurpriseBatch(source.lists, gen);
      }
    } catch (err) {
      if (gen === generation.current) {
        setState({ items: [], loading: false, error: err instanceof Error ? err.message : String(err) });
      }
    } finally {
      if (gen === generation.current) busy.current = false;
    }
    // sourceKey identifies the source; the object itself changes identity on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceKey, loadSurpriseBatch]);

  useEffect(() => {
    void start();
  }, [start]);

  /** Fetch the next surprise batch. Topic feeds are already complete. */
  const loadMore = useCallback(async () => {
    if (source?.kind !== 'surprise' || busy.current) return;
    const gen = generation.current;
    busy.current = true;
    setState((s) => ({ ...s, loading: true }));
    try {
      await loadSurpriseBatch(source.lists, gen);
    } catch {
      // Keep what's already shown; the next scroll retries.
      setState((s) => ({ ...s, loading: false }));
    } finally {
      if (gen === generation.current) busy.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceKey, loadSurpriseBatch]);

  return { ...state, loadMore, refresh: start };
}
