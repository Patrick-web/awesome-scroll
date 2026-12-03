import {
  Button,
  Host,
  HStack,
  Image,
  Label,
  LabeledContent,
  Link,
  List,
  Picker,
  Section,
  Spacer,
  Text,
  Toggle,
} from '@expo/ui/swift-ui';
import { buttonStyle, foregroundStyle, listStyle, pickerStyle, tag, tint } from '@expo/ui/swift-ui/modifiers';
import { router } from 'expo-router';
import { StyleSheet } from 'react-native';

import { colors } from '@/constants/theme';
import { VEIL_LABELS, VEIL_STYLES, type VeilStyle } from '@/constants/veil';
import { haptic } from '@/lib/haptics';
import {
  LINKS_IN,
  LINKS_IN_LABELS,
  setLinksIn,
  setStartTab,
  setSwipeTick,
  setVeil,
  START_TAB_LABELS,
  START_TABS,
  useStore,
  type LinksIn,
  type StartTab,
} from '@/lib/store';

import { APP_VERSION, confirmClearCache, confirmResetSeen, CREDITS, REPO_URL } from './actions';
import {
  SECTION_SYMBOLS,
  SECTION_TITLES,
  SETTINGS_SECTIONS,
  useSectionSummaries,
  type SettingsSection,
} from './sections';

const accent = colors.accent as string;
const secondary = { type: 'hierarchical', style: 'secondary' } as const;
const tertiary = { type: 'hierarchical', style: 'tertiary' } as const;

/** The settings list: one row per category with its current values and a chevron, like iOS Settings. */
export function SettingsHome() {
  const summaries = useSectionSummaries();
  return (
    <Host style={styles.host} colorScheme="dark">
      <List modifiers={[listStyle('insetGrouped'), tint(accent)]}>
        <Section>
          {SETTINGS_SECTIONS.map((s) => (
            <Button
              key={s}
              onPress={() => router.push({ pathname: '/settings/[section]', params: { section: s } })}
              modifiers={[buttonStyle('plain')]}
            >
              <HStack spacing={12}>
                <Label title={SECTION_TITLES[s]} systemImage={SECTION_SYMBOLS[s]} />
                <Spacer />
                <Text modifiers={[foregroundStyle(secondary)]}>{summaries[s]}</Text>
                <Image systemName="chevron.right" size={13} modifiers={[foregroundStyle(tertiary)]} />
              </HStack>
            </Button>
          ))}
        </Section>
      </List>
    </Host>
  );
}

/** One category's settings, as an inset grouped List. */
export function SettingsSectionScreen({ section }: { section: SettingsSection }) {
  const { startTab, linksIn, veil, swipeTick } = useStore();
  return (
    <Host style={styles.host} colorScheme="dark">
      <List modifiers={[listStyle('insetGrouped'), tint(accent)]}>
        {section === 'general' ? (
          <Section title="Start on" footer={<Text>The tab Awesome Scroll opens on.</Text>}>
            <Picker<StartTab> selection={startTab} onSelectionChange={setStartTab} modifiers={[pickerStyle('inline')]}>
              {START_TABS.map((t) => (
                <Text key={t} modifiers={[tag(t)]}>
                  {START_TAB_LABELS[t]}
                </Text>
              ))}
            </Picker>
          </Section>
        ) : null}

        {section === 'browsing' ? (
          <Section
            title="Open links in"
            footer={<Text>Force dark mode for websites is only available on Android.</Text>}
          >
            <Picker<LinksIn> selection={linksIn} onSelectionChange={setLinksIn} modifiers={[pickerStyle('inline')]}>
              {LINKS_IN.map((l) => (
                <Text key={l} modifiers={[tag(l)]}>
                  {LINKS_IN_LABELS[l]}
                </Text>
              ))}
            </Picker>
          </Section>
        ) : null}

        {section === 'feed' ? (
          <>
            <Section title="Loading effect">
              <Picker<VeilStyle>
                selection={veil}
                onSelectionChange={(v) => {
                  haptic('select');
                  setVeil(v);
                }}
                modifiers={[pickerStyle('inline')]}
              >
                {VEIL_STYLES.map((v) => (
                  <Text key={v} modifiers={[tag(v)]}>
                    {VEIL_LABELS[v]}
                  </Text>
                ))}
              </Picker>
            </Section>
            <Section footer={<Text>A light tick each time a swipe lands on the next slide.</Text>}>
              <Toggle
                label="Swipe haptics"
                isOn={swipeTick}
                onIsOnChange={(on) => {
                  setSwipeTick(on);
                  if (on) haptic('tick');
                }}
              />
            </Section>
          </>
        ) : null}

        {section === 'data' ? (
          <Section footer={<Text>Saved items and followed lists are never cleared.</Text>}>
            <Button label="Reset seen history" role="destructive" onPress={confirmResetSeen} />
            <Button label="Clear cached lists" role="destructive" onPress={confirmClearCache} />
          </Section>
        ) : null}

        {section === 'about' ? (
          <Section footer={<Text>{CREDITS}</Text>}>
            <LabeledContent label="Version">
              <Text>{APP_VERSION}</Text>
            </LabeledContent>
            <Link label="Source code on GitHub" destination={REPO_URL} />
          </Section>
        ) : null}
      </List>
    </Host>
  );
}

const styles = StyleSheet.create({ host: { flex: 1 } });
