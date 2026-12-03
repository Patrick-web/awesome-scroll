import { useMemo } from 'react';

import { hexColors } from '@/constants/theme';
import { readmeDocument } from '@/lib/readmeHtml';

/** Web README reader: sandboxed iframe, no scripts; links open in a new tab. */
export function ReadmeView({ html }: { html: string }) {
  const doc = useMemo(() => readmeDocument({ body: html, linksInNewTab: true }), [html]);
  return (
    <iframe
      title="README"
      srcDoc={doc}
      sandbox="allow-popups allow-popups-to-escape-sandbox"
      style={{ border: 0, flex: 1, width: '100%', height: '100%', display: 'block', background: hexColors.surface }}
    />
  );
}
