/**
 * Checks for lists from the GitHub `awesome` topic ("More on GitHub").
 *
 *   npm run test:community        # filter fixtures + live: parse every community list, report the rate
 *
 * Fails if the filter misclassifies a fixture, the search returns nothing, or fewer than half the
 * community lists parse to at least MIN_LIST_ITEMS items.
 */
import { listKey, parseIndex, parseList } from '../src/lib/catalog.ts';
import { fetchReadme } from '../src/lib/github.ts';
import { cleanDescription, communityQuery, looksLikeList, toCommunityLists, type SearchRepo } from '../src/lib/githubTopicMeta.ts';

const MIN_LIST_ITEMS = 5;
let failed = false;
const fail = (msg: string) => {
  failed = true;
  console.error(`FAIL ${msg}`);
};

// Filter fixtures: real tagged repos.
const fixtures: [Pick<SearchRepo, 'name' | 'description'>, boolean][] = [
  [{ name: 'awesome-selfhosted', description: 'A list of Free Software network services' }, true],
  [{ name: 'useful-sites', description: '一名 phper 的网站收藏。' }, false],
  [{ name: 'tools', description: 'Curated list of research tools from the community' }, true],
  [{ name: 'HelloGitHub', description: '分享 GitHub 上有趣、入门级的开源项目。' }, false],
  [{ name: 'dashy', description: 'A self-hostable personal dashboard built for you.' }, false],
  [{ name: 'grist-core', description: 'Grist is the evolution of spreadsheets.' }, false],
  [{ name: 'Awesome-Hacking', description: 'A collection of various awesome lists for hackers' }, true],
];
for (const [repo, want] of fixtures)
  if (looksLikeList(repo) !== want) fail(`looksLikeList(${repo.name}) should be ${want}`);
if (cleanDescription('😎 Awesome lists :iphone: about  things') !== 'Awesome lists about things') fail('cleanDescription');
console.log(`filter fixtures: ${fixtures.length} checked`);

// Live: the same search the app makes, minus lists already in the index.
const index = parseIndex(await fetchReadme({ owner: 'sindresorhus', repo: 'awesome' }));
const repos: SearchRepo[] = [];
for (let page = 1; page <= 3; page++) {
  const url =
    'https://api.github.com/search/repositories?' +
    new URLSearchParams({ q: communityQuery(new Date()), sort: 'stars', order: 'desc', per_page: '100', page: String(page) });
  const res = await fetch(url, { headers: { Accept: 'application/vnd.github+json' } });
  if (!res.ok) {
    fail(`search returned ${res.status}`);
    break;
  }
  repos.push(...(((await res.json()) as { items: SearchRepo[] }).items ?? []));
}
const lists = toCommunityLists(repos, new Set(index.map(listKey)));
console.log(`search: ${repos.length} repos, ${lists.length} community lists after filtering`);
if (!lists.length) fail('no community lists');

const counts: { key: string; n: number }[] = [];
for (let i = 0; i < lists.length; i += 10) {
  const batch = lists.slice(i, i + 10);
  counts.push(
    ...(await Promise.all(
      batch.map(async (l) => {
        try {
          return { key: l.key, n: parseList(await fetchReadme(l), l).length };
        } catch {
          return { key: l.key, n: -1 };
        }
      }),
    )),
  );
}
const ok = counts.filter((c) => c.n >= MIN_LIST_ITEMS);
const rate = ok.length / Math.max(1, counts.length);
console.log(`parse: ${ok.length}/${counts.length} (${Math.round(rate * 100)}%) have >= ${MIN_LIST_ITEMS} items`);
const worst = counts.filter((c) => c.n < MIN_LIST_ITEMS);
if (worst.length) console.log(`below threshold (hidden after first open): ${worst.map((c) => `${c.key}:${c.n}`).join(' ')}`);
if (rate < 0.5) fail(`only ${Math.round(rate * 100)}% of community lists parse`);

if (failed) process.exit(1);
console.log('community OK');
