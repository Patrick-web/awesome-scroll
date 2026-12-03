import { useEffect } from 'react';

import { closeDialog, useDialog } from '@/lib/dialog';

/** Web: the browser's own confirm/alert boxes. */
export function DialogHost() {
  const dialog = useDialog();
  useEffect(() => {
    if (!dialog) return;
    const text = dialog.message ? `${dialog.title}\n\n${dialog.message}` : dialog.title;
    closeDialog(dialog.id);
    if (dialog.onConfirm) {
      if (window.confirm(text)) dialog.onConfirm();
    } else {
      window.alert(text);
    }
  }, [dialog]);
  return null;
}
