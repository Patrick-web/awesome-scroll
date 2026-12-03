import { useCallback, useEffect, useMemo, useState } from 'react';

import { listKey } from '@/lib/catalog';
import { loadCommunityLists } from '@/lib/githubTopic';
import { loadEmptyLists, loadIndex } from '@/lib/lists';
import type { AwesomeList, FeedItem, RepoRef } from '@/lib/types';

/** Category given to lists opened from a link that aren't in the index. */
export const PASTED_CATEGORY = 'Pasted';

let memo: AwesomeList[] | undefined;
let communityDone = false;
let communityLoading: Promise<AwesomeList[]> | undefined;

/**
 * Popular lists from the GitHub `awesome` topic that aren't in the index and haven't turned out
 * empty. Failure (rate limit, offline with no cache) just means none.
 */
function loadCommunity(index: readonly AwesomeList[]): Promise<AwesomeList[]> {
  communityLoading ??= (async () => {
    try {
      const [lists, empty] = await Promise.all([
        loadCommunityLists(new Set(index.map((l) => l.key))),
        loadEmptyLists(),
      ]);
      return lists.filter((l) => !empty.has(l.key));
    } catch {
      return [];
    }
  })();
  return communityLoading;
}

/**
 * Every list, shared between screens: the curated index as soon as it loads, then popular lists
 * from the GitHub `awesome` topic appended once they arrive (category "More on GitHub").
 */
export function useIndex() {
  const [lists, setLists] = useState<AwesomeList[] | undefined>(memo);
  const [error, setError] = useState<string>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const addCommunity = (index: AwesomeList[]) => {
      if (communityDone) return;
      void loadCommunity(index).then((community) => {
        if (!communityDone) {
          communityDone = true;
          memo = [...index, ...community];
        }
        if (!cancelled) setLists(memo);
      });
    };
    // Already loaded by another screen (state started from it); just make sure community lists follow.
    if (memo) {
      addCommunity(memo);
      return () => {
        cancelled = true;
      };
    }
    loadIndex()
      .then((data) => {
        memo = data;
        if (!cancelled) setLists(data);
        addCommunity(data);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err));
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setError(undefined);
    setAttempt((n) => n + 1);
  }, []);
  return { lists, error, retry };
}

/**
 * The full list record for a feed item's channel: the index entry when the
 * list is indexed (for its title and category), plus the logo from the item.
 */
export function channelOf(list: FeedItem['list'], lists: readonly AwesomeList[] | undefined): AwesomeList {
  const indexed = lists?.find((l) => l.key === list.key);
  return indexed
    ? { ...indexed, logo: list.logo ?? indexed.logo }
    : { ...unindexedList(list), title: list.title, logo: list.logo };
}

/** A list that isn't in the index, e.g. opened from a pasted link. */
export function unindexedList({ owner, repo }: RepoRef): AwesomeList {
  return { owner, repo, key: listKey({ owner, repo }), title: repo, description: '', category: PASTED_CATEGORY };
}

/**
 * Find a list by owner/repo. Lists missing from the index (or any list when
 * the index can't load, e.g. offline) are still returned, so any awesome-style
 * repo can be opened. `undefined` only while the index is loading.
 */
export function useList(owner: string | undefined, repo: string | undefined) {
  const { lists, error, retry } = useIndex();
  const ready = !!lists || !!error;
  const list = useMemo(() => {
    if (!owner || !repo || !ready) return undefined;
    const key = listKey({ owner, repo });
    return lists?.find((l) => l.key === key) ?? unindexedList({ owner, repo });
  }, [owner, repo, lists, ready]);
  return { list, lists, error, retry };
}
