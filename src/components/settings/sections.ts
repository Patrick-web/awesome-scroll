import type { SFSymbol } from 'sf-symbols-typescript';
import { Platform } from 'react-native';

import { VEIL_LABELS } from '@/constants/veil';
import { LINKS_IN_LABELS, START_TAB_LABELS, useStore } from '@/lib/store';

import { APP_VERSION } from './actions';

export const SETTINGS_SECTIONS = ['general', 'browsing', 'feed', 'data', 'about'] as const;
export type SettingsSection = (typeof SETTINGS_SECTIONS)[number];

export const SECTION_TITLES: Record<SettingsSection, string> = {
  general: 'General',
  browsing: 'Browsing',
  feed: 'Feed',
  data: 'Data',
  about: 'About',
};

/** SF Symbols for the iOS settings list. */
export const SECTION_SYMBOLS: Record<SettingsSection, SFSymbol> = {
  general: 'gearshape.fill',
  browsing: 'safari.fill',
  feed: 'rectangle.stack.fill',
  data: 'externaldrive.fill',
  about: 'info.circle.fill',
};

export function isSection(s: string | undefined): s is SettingsSection {
  return SETTINGS_SECTIONS.includes(s as SettingsSection);
}

/** One-line summaries of each section's current values, shown on the settings list. */
export function useSectionSummaries(): Record<SettingsSection, string> {
  const { startTab, linksIn, forceDark, veil, swipeTick } = useStore();
  const browsing =
    Platform.OS === 'android'
      ? `${LINKS_IN_LABELS[linksIn]}, dark mode ${forceDark ? 'on' : 'off'}`
      : LINKS_IN_LABELS[linksIn];
  return {
    general: `Start on ${START_TAB_LABELS[startTab]}`,
    browsing,
    // iOS shows these on the same line as the title, so keep them short there.
    feed: Platform.OS === 'ios' ? VEIL_LABELS[veil] : `${VEIL_LABELS[veil]}, swipe haptics ${swipeTick ? 'on' : 'off'}`,
    data: Platform.OS === 'ios' ? '' : 'Seen history and cached lists',
    about: `Version ${APP_VERSION}`,
  };
}
