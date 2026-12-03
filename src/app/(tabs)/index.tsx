import { useMemo } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Feed } from '@/components/Feed';
import { useFeed, type FeedSource } from '@/hooks/useFeed';
import { useTabBarInset } from '@/hooks/useTabBarInset';
import { useIndex } from '@/hooks/useIndex';

/**
 * iOS native tabs float over the screen content (iOS 26), so the feed has to
 * keep its buttons clear of the bar: 49pt bar above the home-indicator inset.
 * On Android the tab bar sits below the content.
 */

/** "Surprise me": an endless feed mixing random items from random lists. */
export default function SurpriseScreen() {
  const insets = useSafeAreaInsets();
  const tabBar = useTabBarInset();
  const { lists, error: indexError, retry } = useIndex();
  const source = useMemo<FeedSource | undefined>(() => (lists ? { kind: 'surprise', lists } : undefined), [lists]);
  const feed = useFeed(source);

  return (
    <Feed
      items={feed.items}
      loading={!indexError && (feed.loading || !lists)}
      error={indexError ?? feed.error}
      onEndReached={feed.loadMore}
      onRetry={indexError ? retry : feed.refresh}
      insetTop={insets.top}
      insetBottom={tabBar + 8}
    />
  );
}
