import type { AwesomeList, FeedItem } from './types';

/** Fisher–Yates shuffle; returns a new array. */
export function shuffle<T>(input: readonly T[], random = Math.random): T[] {
  const out = input.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function pickRandom<T>(input: readonly T[], count: number, random = Math.random): T[] {
  return shuffle(input, random).slice(0, count);
}

/**
 * Order a single list's items for the feed: unseen items first in random
 * order, then already-seen items so the feed never just ends.
 */
export function orderTopicFeed(items: readonly FeedItem[], seen: ReadonlySet<string>): FeedItem[] {
  const fresh = items.filter((i) => !seen.has(i.id));
  const old = items.filter((i) => seen.has(i.id));
  return [...shuffle(fresh), ...shuffle(old)];
}

/** How many lists each "Surprise me" batch pulls from, and items taken from each. */
export const SURPRISE_LISTS_PER_BATCH = 4;
export const SURPRISE_ITEMS_PER_LIST = 3;

/**
 * Build one batch of the mixed feed: a few random items from each of a few
 * random lists. Random lists are where hidden gems come from, since most lists
 * are ones you'd never open on purpose.
 */
export function mixSurpriseBatch(
  perList: readonly (readonly FeedItem[])[],
  seen: ReadonlySet<string>,
  exclude: ReadonlySet<string>,
): FeedItem[] {
  const batch: FeedItem[] = [];
  for (const items of perList) {
    const fresh = items.filter((i) => !seen.has(i.id) && !exclude.has(i.id));
    batch.push(...pickRandom(fresh, SURPRISE_ITEMS_PER_LIST));
  }
  return shuffle(batch);
}

/** Choose lists for the next surprise batch, avoiding recently used ones. */
export function pickSurpriseLists(
  lists: readonly AwesomeList[],
  recent: ReadonlySet<string>,
): AwesomeList[] {
  const pool = lists.filter((l) => !recent.has(l.key));
  return pickRandom(pool.length >= SURPRISE_LISTS_PER_BATCH ? pool : lists, SURPRISE_LISTS_PER_BATCH);
}
