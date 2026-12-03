import { findReadmeLogo, parseGitHubRepo } from './github';
import { parseMarkdownList } from './parse';
import type { AwesomeList, FeedItem, RepoRef } from './types';

/** The master index of awesome lists. */
export const INDEX_REPO: RepoRef = { owner: 'sindresorhus', repo: 'awesome' };

export function listKey({ owner, repo }: RepoRef): string {
  return `${owner}/${repo}`.toLowerCase();
}

/** Turn the master index README into awesome lists. Only GitHub-hosted lists are kept. */
export function parseIndex(markdown: string): AwesomeList[] {
  const lists: AwesomeList[] = [];
  const seen = new Set<string>();
  for (const entry of parseMarkdownList(markdown, INDEX_REPO)) {
    const ref = parseGitHubRepo(entry.url);
    if (!ref) continue;
    const key = listKey(ref);
    if (seen.has(key) || key === listKey(INDEX_REPO)) continue;
    seen.add(key);
    // Nested lists read better with their parent: "Linux › Containers".
    const [category = 'Other', ...rest] = entry.path;
    lists.push({
      ...ref,
      key,
      title: [...rest, entry.name].join(' › '),
      description: entry.description,
      category,
    });
  }
  return lists;
}

/** Turn one awesome list's README into feed items. */
export function parseList(markdown: string, list: AwesomeList): FeedItem[] {
  const self = listKey(list);
  const logo = findReadmeLogo(markdown, list);
  return parseMarkdownList(markdown, list)
    .map((entry): FeedItem => {
      const github = parseGitHubRepo(entry.url) ?? undefined;
      return {
        id: `${list.key}|${entry.url}`,
        name: entry.name,
        url: entry.url,
        description: entry.description,
        path: entry.path,
        list: { key: list.key, title: list.title, owner: list.owner, repo: list.repo, logo },
        github,
      };
    })
    // Drop links back into the list's own repo (license, contributing, ...).
    .filter((item) => !item.github || listKey(item.github) !== self);
}
