/**
 * Tolerant parser for awesome-list READMEs.
 *
 * Most lists follow the sindresorhus/awesome guidelines:
 *
 *   ## Section
 *   ### Subsection
 *   - [Name](https://url) - Short description.
 *
 * Real lists vary: `*` or `+` bullets, nested items, en/em dashes or colons as
 * separators, badges and inline links in descriptions, parent bullets without
 * a link ("- Linux" with nested links). Lines that don't match are skipped
 * instead of failing the whole list.
 */

export type RawEntry = {
  name: string;
  url: string;
  description: string;
  /** Headings plus link-less parent bullets above this entry. */
  path: string[];
};

/** Sections that hold navigation or meta content, not entries. */
const SKIP_SECTION =
  /^(contents|table of contents|toc|index|license|licen[cs]e|contribut(e|ing|ors?)|footnotes|backers|sponsors?|credits|code of conduct|related|related lists|see also|meta)$/i;

const HEADING = /^(#{1,6})\s+(.+?)\s*#*\s*$/;
/** `- [Name](url) rest` with any bullet and indentation. */
const LINK_ITEM = /^(\s*)[-*+]\s+\[([^\]]+)\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)(.*)$/;
/** A bullet with no leading link, e.g. "- Linux" or "- macOS - Apple's OS". */
const PLAIN_ITEM = /^(\s*)[-*+]\s+([^[].*)$/;

/** Strip markdown and HTML from a fragment, leaving readable text. */
export function cleanText(input: string): string {
  return input
    .replace(/<!--[\s\S]*?-->/g, '')
    // Linked badges first: [![alt](img)](url) and [![alt][ref]](url)
    .replace(/\[!\[[^\]]*\](\([^)]*\)|\[[^\]]*\])\]\([^)]*\)/g, '')
    .replace(/!\[[^\]]*\](\([^)]*\)|\[[^\]]*\])/g, '') // images and badges
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1') // links -> text
    .replace(/\[([^\]]*)\]\[[^\]]*\]/g, '$1') // reference links
    .replace(/<[^>]+>/g, '') // html tags
    .replace(/(\*\*|__)(.*?)\1/g, '$2')
    .replace(/(^|\W)[*_](\S[^*_]*?)[*_](?=\W|$)/g, '$1$2')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/:[a-z0-9_+-]+:/g, '') // :emoji: shortcodes
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Remove the separator between name and description ("- ", "– ", ": "). */
function cleanDescription(rest: string): string {
  return cleanText(rest)
    .replace(/^[\s\-–—:|]+/, '')
    .trim();
}

function indentOf(ws: string): number {
  // Tabs count as one level (4 spaces); two spaces is the common nesting step.
  return ws.replace(/\t/g, '    ').length;
}

/**
 * Resolve a link found in `owner/repo`'s README. Relative links point into the
 * repo; anchors (#section) are navigation and return null.
 */
export function resolveUrl(url: string, base?: { owner: string; repo: string }): string | null {
  if (/^https?:\/\//i.test(url)) return url;
  if (url.startsWith('#') || url.startsWith('mailto:')) return null;
  if (!base) return null;
  const path = url.replace(/^\.?\//, '');
  return `https://github.com/${base.owner}/${base.repo}/blob/HEAD/${path}`;
}

export function parseMarkdownList(
  markdown: string,
  base?: { owner: string; repo: string },
): RawEntry[] {
  const entries: RawEntry[] = [];
  const seen = new Set<string>();
  // headings[level] = text, for levels 2..6 (h1 is the list title).
  const headings: string[] = [];
  // Link-less parent bullets by indentation.
  let parents: { indent: number; label: string }[] = [];
  let inFence = false;
  let skipping = false;

  const text = markdown.replace(/<!--[\s\S]*?-->/g, '');

  for (const line of text.split(/\r?\n/)) {
    if (/^\s*(```|~~~)/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;

    const h = HEADING.exec(line);
    if (h) {
      const level = h[1].length;
      const title = cleanText(h[2]);
      if (level >= 2) {
        headings.length = level - 1;
        headings[level - 2] = title;
        // Skip a section and its subsections when its top heading is meta.
        if (level === 2) skipping = SKIP_SECTION.test(title);
      }
      parents = [];
      continue;
    }
    if (skipping) continue;

    const m = LINK_ITEM.exec(line);
    if (m) {
      const indent = indentOf(m[1]);
      parents = parents.filter((p) => p.indent < indent);
      const url = resolveUrl(m[3], base);
      if (!url) continue;
      const name = cleanText(m[2]);
      if (!name || seen.has(url)) continue;
      seen.add(url);
      entries.push({
        name,
        url,
        description: cleanDescription(m[4]),
        path: [...headings.filter(Boolean), ...parents.map((p) => p.label)],
      });
      continue;
    }

    const p = PLAIN_ITEM.exec(line);
    if (p) {
      const indent = indentOf(p[1]);
      parents = parents.filter((x) => x.indent < indent);
      // "macOS - Operating system..." -> "macOS"
      const label = cleanText(p[2]).split(/\s+[-–—]\s+/)[0];
      if (label) parents.push({ indent, label });
    }
  }

  return entries;
}
