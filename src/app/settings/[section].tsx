import { Redirect, Stack, useLocalSearchParams } from 'expo-router';

import { SettingsSectionScreen } from '@/components/settings/Settings';
import { isSection, SECTION_TITLES } from '@/components/settings/sections';

/** One settings category (General, Browsing, Feed, Data, About). */
export default function SettingsSectionRoute() {
  const { section } = useLocalSearchParams<{ section: string }>();
  if (!isSection(section)) return <Redirect href="/settings" />;
  return (
    <>
      <Stack.Screen options={{ title: SECTION_TITLES[section] }} />
      <SettingsSectionScreen section={section} />
    </>
  );
}
