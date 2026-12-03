import { router, usePathname } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import { useEffect } from 'react';

import { colors } from '@/constants/theme';
import { getStartTab } from '@/lib/store';
import { useTabBarHidden } from '@/lib/tabBar';

/** Solar icons (Broken, Bold when selected), rendered to PNG by scripts/gen-icons.mjs. */
const TAB_ICONS = {
  surprise: {
    default: require('../../../assets/tab-icons/surprise.png'),
    selected: require('../../../assets/tab-icons/surprise-selected.png'),
  },
  following: {
    default: require('../../../assets/tab-icons/following.png'),
    selected: require('../../../assets/tab-icons/following-selected.png'),
  },
  topics: {
    default: require('../../../assets/tab-icons/topics.png'),
    selected: require('../../../assets/tab-icons/topics-selected.png'),
  },
  saved: {
    default: require('../../../assets/tab-icons/saved.png'),
    selected: require('../../../assets/tab-icons/saved-selected.png'),
  },
};

export default function TabsLayout() {
  const hidden = useTabBarHidden();
  // Open on the tab chosen in Settings, unless the app was opened on some other screen (a link).
  const pathname = usePathname();
  useEffect(() => {
    const start = getStartTab();
    if (start !== 'index' && pathname === '/') router.replace(`/${start}`);
    // Only on launch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <NativeTabs
      hidden={hidden}
      backgroundColor={colors.background}
      tintColor={colors.accent}
      iconColor={colors.textMuted}
    >
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Icon src={TAB_ICONS.surprise} renderingMode="template" />
        <NativeTabs.Trigger.Label>Explore</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="following">
        <NativeTabs.Trigger.Icon src={TAB_ICONS.following} renderingMode="template" />
        <NativeTabs.Trigger.Label>Following</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="topics">
        <NativeTabs.Trigger.Icon src={TAB_ICONS.topics} renderingMode="template" />
        <NativeTabs.Trigger.Label>Topics</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="saved">
        <NativeTabs.Trigger.Icon src={TAB_ICONS.saved} renderingMode="template" />
        <NativeTabs.Trigger.Label>Saved</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
