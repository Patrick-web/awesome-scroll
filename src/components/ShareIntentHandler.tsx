import Constants, { ExecutionEnvironment } from 'expo-constants';
import { useRootNavigationState } from 'expo-router';
import { useShareIntent } from 'expo-share-intent';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { showDialog } from '@/lib/dialog';
import { haptic } from '@/lib/haptics';
import { parseRepoInput } from '@/lib/github';
import { openRepoFeed } from '@/lib/links';

/**
 * The share extension is native code that Expo Go doesn't include, and there's
 * no share sheet on web. The module loads optionally, so this just turns it off.
 */
const DISABLED = Platform.OS === 'web' || Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

/**
 * Receives links shared to Awesome Scroll from other apps (the OS share sheet)
 * and opens the repo as a list feed. Renders nothing.
 */
export function ShareIntentHandler() {
  const { hasShareIntent, shareIntent, resetShareIntent } = useShareIntent({
    disabled: DISABLED,
    resetOnBackground: true,
  });

  // A share can launch the app; wait until the navigator can take a push.
  const navReady = !!useRootNavigationState()?.key;

  useEffect(() => {
    if (!hasShareIntent || !navReady) return;
    const shared = [shareIntent.webUrl, shareIntent.text].filter(Boolean).join(' ');
    resetShareIntent();
    const ref = parseRepoInput(shared);
    haptic(ref ? 'success' : 'error');
    if (ref) openRepoFeed(ref);
    else
      showDialog({
        title: 'Not a GitHub repo',
        message: 'Share a link to an awesome list on GitHub, like github.com/vinta/awesome-python.',
      });
  }, [hasShareIntent, navReady, shareIntent, resetShareIntent]);

  return null;
}
