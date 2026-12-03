import { memo, useMemo } from 'react';

import { hexColors } from '@/constants/theme';
import { readmeDocument } from '@/lib/readmeHtml';

type Props = { html: string | null; onReady: () => void; padTop: number };

/**
 * Web README preview: a sandboxed iframe (no scripts, no same-origin access),
 * so README markup can't run code in the app's page.
 */
export const ReadmeSlot = memo(function ReadmeSlot({ html, onReady, padTop }: Props) {
  const doc = useMemo(
    () => (html == null ? undefined : readmeDocument({ preview: true, body: html, padTop: padTop + 16 })),
    [html, padTop],
  );
  return (
    <iframe
      title="README preview"
      srcDoc={doc}
      sandbox=""
      onLoad={doc ? onReady : undefined}
      style={{ border: 0, width: '100%', height: '100%', display: 'block', background: hexColors.surface }}
    />
  );
});
