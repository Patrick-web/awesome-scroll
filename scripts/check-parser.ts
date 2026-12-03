/**
 * Smoke test for the awesome-list parser against live READMEs.
 *
 *   npm run test:parser              # index + a fixed sample of lists
 *   npm run test:parser -- 10        # also 10 random lists from the index
 *
 * Fails if the index or a sample list parses to suspiciously few items, or if
 * markdown leaks into names/descriptions.
 */
import { listKey, parseIndex, parseList } from '../src/lib/catalog.ts';
import { fetchReadme } from '../src/lib/github.ts';
import { pickRandom } from '../src/lib/feed.ts';
import type { AwesomeList } from '../src/lib/types.ts';

const SAMPLE = ['sindresorhus/awesome-nodejs', 'vinta/awesome-python', 'avelino/awesome-go', 'jondot/awesome-react-native'];
const MIN_INDEX_LISTS = 300;
const MIN_ITEMS = 50;
const LEAK = /!\[|\]\(|\]\[|\*\*|<\/?[a-z][^>]*>/i;

let failed = false;
const fail = (msg: string) => {
  failed = true;
  console.error(`FAIL ${msg}`);
};

const lists = parseIndex(await fetchReadme({ owner: 'sindresorhus', repo: 'awesome' }));
const categories = new Set(lists.map((l) => l.category));
console.log(`index: ${lists.length} lists in ${categories.size} categories`);
if (lists.length < MIN_INDEX_LISTS) fail(`index has only ${lists.length} lists`);

const randomCount = Number(process.argv[2] ?? 0);
const targets: AwesomeList[] = [
  ...SAMPLE.map((key) => lists.find((l) => l.key === key)).filter((l): l is AwesomeList => !!l),
  ...pickRandom(lists, randomCount),
];

for (const list of targets) {
  const strict = SAMPLE.includes(listKey(list));
  try {
    const items = parseList(await fetchReadme(list), list);
    const leaks = items.filter((i) => LEAK.test(i.name) || LEAK.test(i.description));
    const withDesc = items.filter((i) => i.description).length;
    console.log(
      `${strict ? '*' : ' '} ${list.key}: ${items.length} items, ${items.filter((i) => i.github).length} GitHub, ${withDesc} with description${leaks.length ? `, ${leaks.length} with markdown left` : ''}`,
    );
    if (strict && items.length < MIN_ITEMS) fail(`${list.key} parsed only ${items.length} items`);
    if (leaks.length > Math.max(2, items.length * 0.02)) {
      fail(`${list.key}: markdown leaked into ${leaks.length} items, e.g. ${JSON.stringify(leaks[0].description)}`);
    }
  } catch (err) {
    // Random lists can be moved or deleted; only the fixed sample must load.
    (strict ? fail : console.warn)(`${list.key}: ${err instanceof Error ? err.message : err}`);
  }
}

if (failed) process.exit(1);
console.log('parser OK');
