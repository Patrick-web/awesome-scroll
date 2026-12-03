import { INDEX_REPO, parseIndex, parseList } from './catalog';
import { fetchReadme } from './github';
import { cached } from './storage';
import type { AwesomeList, FeedItem } from './types';

const DAY = 24 * 60 * 60 * 1000;

/** The master index of awesome lists, cached for a day (stale copy used offline). */
export function loadIndex(): Promise<AwesomeList[]> {
  return cached('index', DAY, async () => parseIndex(await fetchReadme(INDEX_REPO)));
}

/** One list's items, cached for a day (stale copy used offline). */
export function loadList(list: AwesomeList): Promise<FeedItem[]> {
  return cached(`list:${list.key}`, DAY, async () => parseList(await fetchReadme(list), list));
}
