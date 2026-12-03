import type { RepoRef } from './types';

/** First path segments on github.com that aren't user/org names. */
const RESERVED = new Set([
  'about', 'apps', 'collections', 'contact', 'customer-stories', 'enterprise', 'explore',
  'features', 'issues', 'login', 'marketplace', 'orgs', 'pricing', 'pulls', 'search',
  'settings', 'site', 'sponsors', 'topics', 'trending', 'users',
]);

/** Parse `https://github.com/owner/repo[/...]` into a repo ref, or null. */
export function parseGitHubRepo(url: string): RepoRef | null {
  const m = /^https?:\/\/(?:www\.)?github\.com\/([^/#?\s]+)\/([^/#?\s]+)/i.exec(url);
  if (!m) return null;
  const owner = m[1];
  const repo = m[2].replace(/\.git$/i, '');
  if (RESERVED.has(owner.toLowerCase()) || !repo) return null;
  return { owner, repo };
}

/**
 * GitHub's social preview card for a repo (shows name, description, stars,
 * language). Served without the API, so no rate limit or token.
 */
export function previewImageUrl({ owner, repo }: RepoRef): string {
  return `https://opengraph.githubassets.com/1/${owner}/${repo}`;
}

/** Common README file names, most common first. */
const README_NAMES = ['README.md', 'readme.md', 'Readme.md', 'README.markdown', 'README'];

/**
 * Fetch a repo's README from raw.githubusercontent.com. `HEAD` resolves to the
 * default branch. raw.githubusercontent.com isn't subject to the REST API rate
 * limit and allows CORS, so this also works on web.
 */
export async function fetchReadme({ owner, repo }: RepoRef): Promise<string> {
  for (const name of README_NAMES) {
    const res = await fetch(`https://raw.githubusercontent.com/${owner}/${repo}/HEAD/${name}`);
    if (res.ok) return res.text();
    if (res.status !== 404) throw new Error(`GitHub returned ${res.status} for ${owner}/${repo}`);
  }
  throw new Error(`No README found for ${owner}/${repo}`);
}

export function repoUrl({ owner, repo }: RepoRef): string {
  return `https://github.com/${owner}/${repo}`;
}
