/**
 * README HTML sanitizer, native (and Node). React Native has no DOM, so the
 * README WebView shell runs DOMPurify inside the page before inserting the
 * HTML (see `readmeDocument`). Nothing to do here.
 */
export function sanitizeReadme(html: string): string {
  return html;
}
