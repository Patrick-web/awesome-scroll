import { communityQuery, toCommunityLists, type SearchRepo } from './githubTopicMeta';
import { cached } from './storage';
import type { AwesomeList } from './types';

const DAY = 24 * 60 * 60 * 1000;
const PAGES = 3;
const PER_PAGE = 100;

async function searchPage(query: string, page: number): Promise<SearchRepo[]> {
  const url =
    'https://api.github.com/search/repositories?' +
    new URLSearchParams({ q: query, sort: 'stars', order: 'desc', per_page: String(PER_PAGE), page: String(page) });
  const res = await fetch(url, { headers: { Accept: 'application/vnd.github+json' } });
  if (!res.ok) throw new Error(`GitHub search returned ${res.status}`);
  const body = (await res.json()) as { items?: SearchRepo[] };
  return body.items ?? [];
}

/**
 * The most-starred repos tagged `awesome` on GitHub (top 300), as lists. Three unauthenticated
 * search requests, cached for a day; the stale copy is used when rate-limited or offline.
 * Lists in `known` (the curated index) are left out.
 */
export async function loadCommunityLists(known: ReadonlySet<string>): Promise<AwesomeList[]> {
  const repos = await cached('community', DAY, async () => {
    const query = communityQuery(new Date());
    const all: SearchRepo[] = [];
    for (let page = 1; page <= PAGES; page++) {
      const items = await searchPage(query, page);
      // Keep only the fields we use, so the cache stays small.
      all.push(
        ...items.map(({ name, full_name, owner, description, stargazers_count, pushed_at, archived, fork }) => ({
          name,
          full_name,
          owner: { login: owner.login },
          description,
          stargazers_count,
          pushed_at,
          archived,
          fork,
        })),
      );
      if (items.length < PER_PAGE) break;
    }
    return all;
  });
  return toCommunityLists(repos, known);
}
