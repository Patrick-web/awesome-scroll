import { INDEX_REPO, parseIndex, parseList } from './catalog';
import { fetchReadme } from './github';
import { cached, getJSON, setJSON } from './storage';
import type { AwesomeList, FeedItem } from './types';

const DAY = 24 * 60 * 60 * 1000;
const WEEK = 7 * DAY;
/** A list with fewer items than this is treated as "not really a list". */
export const MIN_LIST_ITEMS = 5;

/** The master index of awesome lists, cached for a day (stale copy used offline). */
export function loadIndex(): Promise<AwesomeList[]> {
  return cached('index', DAY, async () => parseIndex(await fetchReadme(INDEX_REPO)));
}

/** One list's items, cached for a day (stale copy used offline). */
export async function loadList(list: AwesomeList): Promise<FeedItem[]> {
  const items = await cached(`list:${list.key}`, DAY, async () => parseList(await fetchReadme(list), list));
  noteListSize(list.key, items.length);
  return items;
}

// Lists that parsed to (almost) nothing, with when that was seen. Remembered for a week, so
// tagged repos that aren't really lists drop out of Surprise and "More on GitHub".
let empty: Record<string, number> | undefined;
let loadingEmpty: Promise<Record<string, number>> | undefined;

async function emptyMap(): Promise<Record<string, number>> {
  if (empty) return empty;
  loadingEmpty ??= getJSON<Record<string, number>>('empty-lists').then((stored) => {
    const now = Date.now();
    empty = Object.fromEntries(Object.entries(stored ?? {}).filter(([, at]) => now - at < WEEK));
    return empty;
  });
  return loadingEmpty;
}

function noteListSize(key: string, count: number) {
  void emptyMap().then((map) => {
    const isEmpty = count < MIN_LIST_ITEMS;
    if (isEmpty === key in map) return;
    if (isEmpty) map[key] = Date.now();
    else delete map[key];
    void setJSON('empty-lists', map);
  });
}

/** Keys of lists that recently parsed to fewer than `MIN_LIST_ITEMS` items. */
export async function loadEmptyLists(): Promise<ReadonlySet<string>> {
  return new Set(Object.keys(await emptyMap()));
}
