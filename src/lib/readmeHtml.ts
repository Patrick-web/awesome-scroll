import { Marked } from 'marked';

import { hexColors } from '@/constants/theme';

import { PURIFY_SOURCE } from './generated/purify';
import { resolveRepoUrl } from './github';
import { PURIFY_CONFIG, PURIFY_URI_PATTERN } from './purifyConfig';
import { sanitizeReadme } from './sanitize';
import type { RepoRef } from './types';

/** A card only shows the top of a README, so the preview renders just this much markdown. */
export const PREVIEW_CHARS = 20_000;

const marked = new Marked({ gfm: true, breaks: false });

/** Cut markdown at a line break near `max` characters, closing an open code fence. */
function truncate(md: string, max: number): string {
  if (md.length <= max) return md;
  const cut = md.lastIndexOf('\n', max);
  let out = md.slice(0, cut > max / 2 ? cut : max);
  if ((out.match(/^\s*(```|~~~)/gm)?.length ?? 0) % 2 === 1) out += '\n```';
  return out;
}

const escapeAttr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');

/**
 * Strip obvious active content and fix up relative URLs. This is tidying, not
 * the security boundary: DOMPurify sanitizes the HTML in a real DOM before it
 * is shown (inside the WebView on native, in `sanitizeReadme` on web), and the
 * document's CSP blocks scripts, forms and plugins.
 */
function clean(html: string, ref: RepoRef): string {
  return html
    .replace(/<(script|style|iframe|object|embed|frame|frameset|form|noscript|template)\b[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/<(script|style|iframe|object|embed|frame|frameset|form|input|button|link|meta|base)\b[^>]*>/gi, '')
    // Attributes are only touched inside tags; text (including code) is escaped by now.
    .replace(/<[a-z][^>]*>/gi, (tag) =>
      tag
        .replace(/\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
        .replace(/\s(src|href)\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/gi, (_m, attr: string, _v, dq, sq, bare) => {
          const kind = attr.toLowerCase() as 'src' | 'href';
          const url = resolveRepoUrl(dq ?? sq ?? bare ?? '', ref, kind);
          return url == null ? '' : ` ${kind}="${escapeAttr(url)}"`;
        })
        // <picture><source srcset="./dark.png"> and <img srcset="a.png 2x, b.png 3x">
        .replace(/\s(srcset)\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/gi, (_m, _a, _v, dq, sq, bare) => {
          const list = String(dq ?? sq ?? bare ?? '')
            .split(',')
            .map((part) => {
              const [u, ...desc] = part.trim().split(/\s+/);
              const url = u ? resolveRepoUrl(u, ref, 'src') : null;
              return url ? [url, ...desc].join(' ') : null;
            })
            .filter(Boolean);
          return list.length ? ` srcset="${escapeAttr(list.join(', '))}"` : '';
        })
        .replace(/^<img\b/i, '<img loading="lazy" decoding="async"')
        .replace(/^<a\b/i, '<a rel="noopener noreferrer"'),
    );
}

/** README markdown → sanitized HTML fragment with absolute URLs. */
export function readmeToHtml(markdown: string, ref: RepoRef, opts: { maxChars?: number } = {}): string {
  const md = opts.maxChars ? truncate(markdown, opts.maxChars) : markdown;
  const html = marked.parse(md, { async: false });
  return sanitizeReadme(clean(html, ref));
}

/**
 * Fresh per document, so README markup can't carry a matching nonce. The CSP
 * then blocks every script but the shell's own, and all inline handlers.
 */
function makeNonce(): string {
  let n = '';
  for (let i = 0; i < 4; i++) n += Math.random().toString(36).slice(2, 10);
  return n;
}

/** JSON that is safe to place inside a <script> element. */
const scriptJson = (v: unknown) =>
  JSON.stringify(v).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

const CSS = `
:root { color-scheme: dark; }
* { box-sizing: border-box; }
html, body { margin: 0; background: ${hexColors.surface}; }
body {
  color: #E6EDF3;
  font: 15px/1.55 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  padding: 16px 18px 32px;
  word-wrap: break-word;
  -webkit-text-size-adjust: 100%;
}
body.preview { overflow: hidden; pointer-events: none; user-select: none; -webkit-user-select: none; }
#content { opacity: 0; transition: opacity 120ms ease-out; }
#content.on { opacity: 1; }
h1, h2, h3, h4, h5, h6 { margin: 1.2em 0 0.5em; line-height: 1.25; font-weight: 700; }
h1 { font-size: 1.7em; padding-bottom: .3em; border-bottom: 1px solid #30363D; }
h2 { font-size: 1.35em; padding-bottom: .3em; border-bottom: 1px solid #30363D; }
h3 { font-size: 1.15em; }
body > #content > :first-child { margin-top: 0; }
p, ul, ol, blockquote, pre, table { margin: 0 0 1em; }
a { color: #4493F8; text-decoration: none; }
img { max-width: 100%; height: auto; vertical-align: middle; }
p[align="center"], div[align="center"], h1[align="center"], h2[align="center"], h3[align="center"] { text-align: center; }
code { font: 0.86em ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; background: #6E768166; padding: .15em .35em; border-radius: 6px; }
pre { background: #161B22; padding: 12px; border-radius: 8px; overflow-x: auto; }
pre code { background: none; padding: 0; font-size: 0.82em; }
blockquote { margin-left: 0; padding: 0 1em; color: #9198A1; border-left: .25em solid #3D444D; }
table { border-collapse: collapse; display: block; overflow-x: auto; }
th, td { border: 1px solid #3D444D; padding: 6px 12px; }
hr { border: 0; height: 2px; background: #3D444D; margin: 1.5em 0; }
ul, ol { padding-left: 1.6em; }
li + li { margin-top: .2em; }
details summary { cursor: pointer; }
`;

type DocOptions = {
  /** Non-interactive preview: no scrolling, no touches. */
  preview?: boolean;
  /**
   * README HTML to show. With `bridge` it's inserted by the script via
   * innerHTML (where <script> never runs), not placed in the page source.
   */
  body?: string;
  /** Include the native bridge script (`__setContent`, link taps, ready messages). */
  bridge?: boolean;
  /** Open links in a new tab (web, where there's no native bridge). */
  linksInNewTab?: boolean;
  /** Top padding in px (full-bleed previews start under the status bar). */
  padTop?: number;
};

/**
 * The script inside the document. `__setContent(html, token)` swaps the README
 * without a page load and reports `{type:'ready', token}` after the next
 * paint. Link taps are posted as `{type:'link', url}` so the app decides.
 */
const BRIDGE = `
(function () {
  var post = function (m) { window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify(m)); };
  var el = document.getElementById('content');
  var cfg = __PURIFY_CONFIG__;
  cfg.ALLOWED_URI_REGEXP = new RegExp(__PURIFY_URI__, 'i');
  window.__setContent = function (html, token) {
    el.classList.remove('on');
    // Sanitized in this page's DOM. Fail closed if DOMPurify didn't load.
    el.innerHTML = window.DOMPurify ? window.DOMPurify.sanitize(html, cfg) : '';
    window.scrollTo(0, 0);
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      el.classList.add('on');
      post({ type: 'ready', token: token });
    }); });
  };
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    var href = a.getAttribute('href');
    if (!href || href.charAt(0) === '#') return;
    e.preventDefault();
    post({ type: 'link', url: a.href });
  }, true);
  if (typeof __INITIAL__ === 'string') { window.__setContent(__INITIAL__, 0); }
  post({ type: 'shell' });
})();
`;

/** A complete HTML document for a README (or an empty shell to fill later). */
export function readmeDocument({ preview, body = '', bridge, linksInNewTab, padTop }: DocOptions = {}): string {
  const nonce = makeNonce();
  const csp = [
    "default-src 'none'",
    'img-src https: http: data:',
    "style-src 'unsafe-inline'",
    'media-src https:',
    `script-src ${bridge ? `'nonce-${nonce}'` : "'none'"}`,
    "object-src 'none'",
    "form-action 'none'",
    "base-uri 'none'",
  ].join('; ');
  return `<!DOCTYPE html><html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
<meta http-equiv="Content-Security-Policy" content="${csp}">
${linksInNewTab ? '<base target="_blank">' : ''}
<style>${CSS}</style></head>
<body class="${preview ? 'preview' : ''}"${padTop ? ` style="padding-top:${Math.round(padTop)}px"` : ''}><div id="content"${!bridge ? ' class="on"' : ''}>${bridge ? '' : body}</div>
${
  bridge
    ? `<script nonce="${nonce}">${PURIFY_SOURCE}</script>
<script nonce="${nonce}">var __INITIAL__ = ${body ? scriptJson(body) : 'null'};
var __PURIFY_CONFIG__ = ${scriptJson(PURIFY_CONFIG)};
var __PURIFY_URI__ = ${scriptJson(PURIFY_URI_PATTERN)};${BRIDGE}</script>`
    : ''
}
</body></html>`;
}

/** JS to run in a bridged document to swap in new README HTML. */
export function setContentScript(html: string, token: number): string {
  return `window.__setContent && window.__setContent(${JSON.stringify(html)}, ${token}); true;`;
}

export type BridgeMessage = { type: 'shell' } | { type: 'ready'; token: number } | { type: 'link'; url: string };

export function parseBridgeMessage(data: string): BridgeMessage | null {
  try {
    const m = JSON.parse(data) as BridgeMessage;
    return m && typeof m.type === 'string' ? m : null;
  } catch {
    return null;
  }
}
