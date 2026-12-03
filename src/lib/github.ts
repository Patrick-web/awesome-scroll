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
 * Resolve a README-relative URL. Images point at raw.githubusercontent.com so
 * they load; links point at the file's page on github.com.
 */
export function resolveRepoUrl(url: string, { owner, repo }: RepoRef, kind: 'src' | 'href'): string | null {
  const u = url.trim().replace(/&amp;/g, '&');
  if (!u) return null;
  if (u.startsWith('#')) return u;
  if (/^javascript:|^vbscript:/i.test(u)) return null;
  if (/^data:/i.test(u)) return kind === 'src' && /^data:image\//i.test(u) ? u : null;
  if (u.startsWith('//')) return `https:${u}`;
  if (/^[a-z][a-z0-9+.-]*:/i.test(u)) {
    // github.com/o/r/blob/<ref>/img.png renders an HTML page; use the raw file.
    if (kind === 'src') {
      const m = /^https?:\/\/github\.com\/([^/]+)\/([^/]+)\/(?:blob|raw)\/(.+)$/i.exec(u);
      if (m) return `https://raw.githubusercontent.com/${m[1]}/${m[2]}/${m[3]}`;
    }
    return u;
  }
  const path = u.replace(/^\.?\//, '');
  return kind === 'src'
    ? `https://raw.githubusercontent.com/${owner}/${repo}/HEAD/${path}`
    : `https://github.com/${owner}/${repo}/blob/HEAD/${path}`;
}

/**
 * Find a GitHub repo in pasted or shared text. Accepts full or scheme-less
 * github.com URLs (any sub-path), raw.githubusercontent.com URLs, GitHub Pages
 * (`owner.github.io/repo`) and bare `owner/repo`. Shares often arrive as
 * "Page title https://…", so every token is tried in order.
 */
export function parseRepoInput(text: string): RepoRef | null {
  const tokens = text.trim().split(/\s+/);
  for (const token of tokens) {
    const t = token.replace(/^[<("'[]+|[>)"'\].,;!]+$/g, '');
    if (!t) continue;

    const url = /^(?:https?:\/\/)?(?:www\.)?github\.com\//i.test(t)
      ? t.replace(/^(?:https?:\/\/)?(?:www\.)?/i, 'https://')
      : null;
    if (url) {
      const ref = parseGitHubRepo(url.replace(/[?#].*$/, ''));
      if (ref) return ref;
      continue;
    }

    const raw = /^(?:https?:\/\/)?raw\.githubusercontent\.com\/([^/\s]+)\/([^/\s?#]+)/i.exec(t);
    if (raw) return parseGitHubRepo(`https://github.com/${raw[1]}/${raw[2]}`);

    const pages = /^(?:https?:\/\/)?([a-z0-9-]+)\.github\.io\/([^/\s?#]+)/i.exec(t);
    if (pages) return parseGitHubRepo(`https://github.com/${pages[1]}/${pages[2]}`);
  }
  // Bare owner/repo only when it's all that was pasted, so prose like
  // "and/or" in shared text isn't mistaken for a repo.
  const bare = tokens.length === 1 ? /^([a-z0-9][a-z0-9-]{0,38})\/([\w.-]{1,100})$/i.exec(tokens[0]) : null;
  if (bare && !/^\.+$/.test(bare[2])) return parseGitHubRepo(`https://github.com/${bare[1]}/${bare[2]}`);
  return null;
}

/**
 * GitHub's social preview card for a repo (shows name, description, stars,
 * language). Served without the API, so no rate limit or token.
 */
export function previewImageUrl({ owner, repo }: RepoRef): string {
  return `https://opengraph.githubassets.com/1/${owner}/${repo}`;
}

/** Image hosts and paths that are badges, not logos. */
const BADGE = /shields\.io|badgen\.net|badge\.fury|awesome\.re|travis-ci\.|circleci\.com|codecov\.io|coveralls\.io|app\.netlify|vercel\.com\/button|deploy-button|herokucdn|badge|\/actions\/workflows\/|buymeacoffee|ko-fi|liberapay|opencollective|patreon|discord(app)?\.com\/api|img\.youtube|contrib\.rocks|star-history|api\.star|github-readme-stats|\.gif(\?|$)/i;

/**
 * The list's logo: the first image near the top of its README that isn't a
 * badge. GitHub repos have no logo field of their own; most awesome lists
 * open with a logo image instead.
 */
export function findReadmeLogo(markdown: string, ref: RepoRef): string | undefined {
  const head = markdown.slice(0, 6000);
  const re = /!\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)|<img\b[^>]*?\bsrc\s*=\s*["']([^"']+)["']/gi;
  for (let m = re.exec(head); m; m = re.exec(head)) {
    const url = resolveRepoUrl(m[1] ?? m[2] ?? '', ref, 'src');
    if (url && /^https:/.test(url) && !BADGE.test(url)) return url;
  }
  return undefined;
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
