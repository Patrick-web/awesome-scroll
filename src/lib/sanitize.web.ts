import DOMPurify from 'dompurify';

import { PURIFY_CONFIG, PURIFY_URI_PATTERN } from './purifyConfig';

const config = { ...PURIFY_CONFIG, ALLOWED_URI_REGEXP: new RegExp(PURIFY_URI_PATTERN, 'i') };

/**
 * README HTML sanitizer, web. Runs DOMPurify against the app page's DOM; the
 * README iframes are sandboxed with scripts off, so it can't run in there.
 */
export function sanitizeReadme(html: string): string {
  return DOMPurify.sanitize(html, config);
}
