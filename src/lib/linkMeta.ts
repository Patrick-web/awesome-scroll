/** Parsing for link previews. No React Native imports, so Node tests can load it. */

/** What a link looks like when shared: its card image, site name and icon. */
export type LinkPreview = {
  image?: string;
  title?: string;
  description?: string;
  siteName?: string;
  icon?: string;
};

export function originOf(url: string): string {
  return /^(https?:\/\/[^/?#]+)/i.exec(url)?.[1] ?? '';
}

/** Resolve a (possibly relative) URL found in a page against the page URL. Only http(s) results. */
function resolve(raw: string | undefined, page: string): string | undefined {
  if (!raw) return undefined;
  const v = raw.trim();
  let out: string;
  if (/^https?:\/\//i.test(v)) out = v;
  else if (v.startsWith('//')) out = `https:${v}`;
  else if (v.startsWith('/')) out = originOf(page) + v;
  else if (/^[a-z][a-z0-9+.-]*:/i.test(v))
    return undefined; // data:, javascript:, …
  else out = page.replace(/[?#].*$/, '').replace(/[^/]*$/, '') + v;
  return out.replace(/^http:\/\//i, 'https://');
}

function decode(s: string): string {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCharCode(Number(n)));
}

function attrs(tag: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of tag.matchAll(/([a-zA-Z:-]+)\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/g)) {
    out[m[1].toLowerCase()] = decode(m[3] ?? m[4] ?? m[5] ?? '');
  }
  return out;
}

/** Pull Open Graph / Twitter card fields and an icon out of a page's HTML. Exported for tests. */
export function parseLinkPreview(html: string, url: string): LinkPreview {
  const meta: Record<string, string> = {};
  for (const m of html.matchAll(/<meta\b[^>]*>/gi)) {
    const a = attrs(m[0]);
    const key = (a.property ?? a.name ?? '').toLowerCase();
    if (key && a.content && !(key in meta)) meta[key] = a.content;
  }
  let icon: string | undefined;
  let iconScore = -1;
  for (const m of html.matchAll(/<link\b[^>]*>/gi)) {
    const a = attrs(m[0]);
    const rel = (a.rel ?? '').toLowerCase();
    // Prefer the big touch icon, then any icon. Skip SVG (expo-image can't always draw it) and mask icons.
    const score = rel.includes('apple-touch-icon') ? 2 : /\bicon\b/.test(rel) && !rel.includes('mask') ? 1 : -1;
    if (score > iconScore && a.href && !/\.svg(\?|$)/i.test(a.href)) {
      icon = a.href;
      iconScore = score;
    }
  }
  const title = meta['og:title'] ?? meta['twitter:title'] ?? /<title[^>]*>([^<]*)<\/title>/i.exec(html)?.[1];
  return {
    image: resolve(
      meta['og:image:secure_url'] ?? meta['og:image'] ?? meta['twitter:image'] ?? meta['twitter:image:src'],
      url,
    ),
    title: title ? decode(title).trim() : undefined,
    description: meta['og:description'] ?? meta['description'] ?? meta['twitter:description'],
    siteName: meta['og:site_name'],
    icon: resolve(icon, url) ?? `${originOf(url)}/favicon.ico`,
  };
}
