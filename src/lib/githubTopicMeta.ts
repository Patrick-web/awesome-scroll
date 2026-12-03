import type { AwesomeList } from './types';

/** Category for lists found through the GitHub `awesome` topic rather than the curated index. */
export const COMMUNITY_CATEGORY = 'More on GitHub';

export const COMMUNITY_MIN_STARS = 200;
/** Only lists pushed to within this many years. */
export const COMMUNITY_MAX_AGE_YEARS = 2;

/** The fields we read from a GitHub search result. */
export type SearchRepo = {
  name: string;
  full_name: string;
  owner: { login: string };
  description: string | null;
  stargazers_count: number;
  pushed_at: string;
  archived?: boolean;
  fork?: boolean;
};

/** The search query: popular, recently maintained repos tagged `awesome`. */
export function communityQuery(now: Date): string {
  const since = new Date(now);
  since.setFullYear(since.getFullYear() - COMMUNITY_MAX_AGE_YEARS);
  const day = since.toISOString().slice(0, 10);
  return `topic:awesome stars:>=${COMMUNITY_MIN_STARS} pushed:>${day} archived:false fork:false`;
}

const LIST_WORDS = /\b(awesome|curated|list of|lists? for|collection|resources)\b/i;

/**
 * Whether a tagged repo looks like a list. The topic is self-applied, so many tagged repos are apps,
 * dashboards or magazines. A name with "awesome" or a list-like description is required.
 */
export function looksLikeList(repo: Pick<SearchRepo, 'name' | 'description'>): boolean {
  return /awesome/i.test(repo.name) || LIST_WORDS.test(repo.description ?? '');
}

/** The master index repo, which is tagged too but is the index rather than a list in it. */
const INDEX_KEY = 'sindresorhus/awesome';

/** GitHub descriptions carry emoji and `:shortcode:`s; the app shows no emoji. */
export function cleanDescription(text: string | null): string {
  return (text ?? '')
    .replace(/:[a-z0-9_+-]+:/gi, ' ')
    .replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}\u{20E3}]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Map search results to lists: drop non-lists, archived repos, forks and anything already known. */
export function toCommunityLists(repos: readonly SearchRepo[], known: ReadonlySet<string>): AwesomeList[] {
  const out: AwesomeList[] = [];
  const seen = new Set([...known, INDEX_KEY]);
  for (const r of repos) {
    const key = r.full_name.toLowerCase();
    if (seen.has(key) || r.archived || r.fork || !looksLikeList(r)) continue;
    seen.add(key);
    out.push({
      owner: r.owner.login,
      repo: r.name,
      key,
      title: r.name,
      description: cleanDescription(r.description),
      category: COMMUNITY_CATEGORY,
      source: 'github',
      stars: r.stargazers_count,
      pushedAt: r.pushed_at,
    });
  }
  return out;
}

/** "1.2k", "34k", "870". */
export function formatStars(n: number): string {
  if (n < 1000) return String(n);
  const k = n / 1000;
  return `${k < 10 ? k.toFixed(1).replace(/\.0$/, '') : Math.round(k)}k`;
}
