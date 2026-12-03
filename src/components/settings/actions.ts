import Constants from 'expo-constants';

import { showDialog } from '@/lib/dialog';
import { haptic } from '@/lib/haptics';
import { clearCache } from '@/lib/storage';
import { clearSeen, getSeen } from '@/lib/store';

export const APP_VERSION = Constants.expoConfig?.version ?? '';
export const REPO_URL = 'https://github.com/Patrick-web/awesome-scroll';
export const CREDITS =
  'Icons: Solar by 480 Design (CC BY 4.0) and Akar Icons (MIT). Fonts: JetBrains Mono and Google Sans Flex (OFL). Lists from sindresorhus/awesome and the GitHub awesome topic.';

/** Ask, then forget which items have been seen, so they can show up in feeds again. */
export function confirmResetSeen() {
  const count = getSeen().size;
  showDialog({
    title: 'Reset seen history?',
    message: `Forgets ${count} seen ${count === 1 ? 'item' : 'items'}, so they can show up in your feeds again.`,
    confirmLabel: 'Reset',
    destructive: true,
    onConfirm: () => {
      clearSeen();
      haptic('success');
    },
  });
}

/** Ask, then drop the cached lists; they download again when next opened. */
export function confirmClearCache() {
  showDialog({
    title: 'Clear cached lists?',
    message: 'Lists and READMEs download again the next time you open them. Saved items are kept.',
    confirmLabel: 'Clear',
    destructive: true,
    onConfirm: () =>
      void clearCache().then(() => {
        haptic('success');
      }),
  });
}
