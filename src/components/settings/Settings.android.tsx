import {
  HorizontalDivider,
  Host,
  Icon,
  LazyColumn,
  ListItem,
  RadioButton,
  Switch,
  Text,
} from '@expo/ui/jetpack-compose';
import { clickable, padding, selectable, toggleable } from '@expo/ui/jetpack-compose/modifiers';
import { router } from 'expo-router';
import { Linking, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/constants/theme';
import { VEIL_LABELS, VEIL_STYLES } from '@/constants/veil';
import { haptic } from '@/lib/haptics';
import {
  LINKS_IN,
  LINKS_IN_LABELS,
  setForceDark,
  setLinksIn,
  setStartTab,
  setSwipeTick,
  setVeil,
  START_TAB_LABELS,
  START_TABS,
  useStore,
} from '@/lib/store';

import { APP_VERSION, confirmClearCache, confirmResetSeen, CREDITS, REPO_URL } from './actions';
import { SECTION_TITLES, SETTINGS_SECTIONS, useSectionSummaries, type SettingsSection } from './sections';

/** Solar icons rendered to PNG by scripts/gen-icons.mjs (Compose `Icon` takes images). */
const SECTION_ICONS: Record<SettingsSection, number> = {
  general: require('../../../assets/settings-icons/general.png'),
  browsing: require('../../../assets/settings-icons/browsing.png'),
  feed: require('../../../assets/settings-icons/feed.png'),
  data: require('../../../assets/settings-icons/data.png'),
  about: require('../../../assets/settings-icons/about.png'),
};
const CHEVRON = require('../../../assets/settings-icons/chevron.png');

const itemColors = {
  containerColor: colors.background,
  contentColor: colors.text,
  supportingContentColor: colors.textMuted,
};
const radioColors = { selectedColor: colors.accent, unselectedColor: colors.textMuted };
const switchColors = { checkedTrackColor: colors.accent, checkedThumbColor: colors.onAccent };

/** The settings list: one row per category with a summary of its values, like Android Settings. */
export function SettingsHome() {
  const summaries = useSectionSummaries();
  return (
    <Page>
      {SETTINGS_SECTIONS.map((s) => (
        <Row
          key={s}
          icon={SECTION_ICONS[s]}
          label={SECTION_TITLES[s]}
          detail={summaries[s]}
          chevron
          onPress={() => router.push({ pathname: '/settings/[section]', params: { section: s } })}
        />
      ))}
    </Page>
  );
}

/** One category's settings, as a Material 3 list. */
export function SettingsSectionScreen({ section }: { section: SettingsSection }) {
  const { startTab, linksIn, veil, swipeTick, forceDark } = useStore();
  return (
    <Page>
      {section === 'general' ? (
        <>
          <Header>Start on</Header>
          {START_TABS.map((t) => (
            <Choice key={t} label={START_TAB_LABELS[t]} selected={startTab === t} onSelect={() => setStartTab(t)} />
          ))}
        </>
      ) : null}

      {section === 'browsing' ? (
        <>
          <SwitchRow
            label="Force dark mode"
            detail="Darken websites that have no dark theme of their own"
            value={forceDark}
            onChange={setForceDark}
          />
          <Header>Open links in</Header>
          {LINKS_IN.map((l) => (
            <Choice key={l} label={LINKS_IN_LABELS[l]} selected={linksIn === l} onSelect={() => setLinksIn(l)} />
          ))}
        </>
      ) : null}

      {section === 'feed' ? (
        <>
          <SwitchRow
            label="Swipe haptics"
            detail="A light tick each time a swipe lands on the next slide"
            value={swipeTick}
            onChange={(on) => {
              setSwipeTick(on);
              if (on) haptic('tick');
            }}
          />
          <Header>Loading effect</Header>
          {VEIL_STYLES.map((v) => (
            <Choice
              key={v}
              label={VEIL_LABELS[v]}
              selected={veil === v}
              onSelect={() => {
                haptic('select');
                setVeil(v);
              }}
            />
          ))}
        </>
      ) : null}

      {section === 'data' ? (
        <>
          <Row
            label="Reset seen history"
            detail="Seen items can show up in your feeds again"
            onPress={confirmResetSeen}
          />
          <Row
            label="Clear cached lists"
            detail="Saved items and followed lists are kept"
            onPress={confirmClearCache}
          />
        </>
      ) : null}

      {section === 'about' ? (
        <>
          <Row label="Version" detail={APP_VERSION} />
          <Row
            label="Source code"
            detail="github.com/Patrick-web/awesome-scroll"
            onPress={() => void Linking.openURL(REPO_URL)}
          />
          <ListItem colors={itemColors}>
            <ListItem.SupportingContent>
              <Text>{CREDITS}</Text>
            </ListItem.SupportingContent>
          </ListItem>
        </>
      ) : null}
    </Page>
  );
}

function Page({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <Host style={styles.host}>
      <LazyColumn contentPadding={{ top: 8, bottom: insets.bottom + 24 }}>{children}</LazyColumn>
    </Host>
  );
}

function Header({ children }: { children: string }) {
  return (
    <Text color={colors.accent} style={{ typography: 'labelLarge' }} modifiers={[padding(16, 24, 16, 8)]}>
      {children}
    </Text>
  );
}

function Choice({ label, selected, onSelect }: { label: string; selected: boolean; onSelect: () => void }) {
  return (
    <>
      <ListItem colors={itemColors} modifiers={[selectable(selected, onSelect, 'radioButton')]}>
        <ListItem.LeadingContent>
          <RadioButton selected={selected} onClick={onSelect} colors={radioColors} />
        </ListItem.LeadingContent>
        <ListItem.HeadlineContent>
          <Text>{label}</Text>
        </ListItem.HeadlineContent>
      </ListItem>
      <Divider />
    </>
  );
}

function SwitchRow({
  label,
  detail,
  value,
  onChange,
}: {
  label: string;
  detail: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <>
      <ListItem colors={itemColors} modifiers={[toggleable(value, () => onChange(!value), { role: 'switch' })]}>
        <ListItem.HeadlineContent>
          <Text>{label}</Text>
        </ListItem.HeadlineContent>
        <ListItem.SupportingContent>
          <Text>{detail}</Text>
        </ListItem.SupportingContent>
        <ListItem.TrailingContent>
          <Switch value={value} onCheckedChange={onChange} colors={switchColors} />
        </ListItem.TrailingContent>
      </ListItem>
      <Divider />
    </>
  );
}

function Row({
  icon,
  label,
  detail,
  chevron,
  onPress,
}: {
  icon?: number;
  label: string;
  detail: string;
  chevron?: boolean;
  onPress?: () => void;
}) {
  return (
    <>
      <ListItem colors={itemColors} modifiers={onPress ? [clickable(onPress)] : []}>
        {icon != null ? (
          <ListItem.LeadingContent>
            <Icon source={icon} tint={colors.accent} size={24} />
          </ListItem.LeadingContent>
        ) : null}
        <ListItem.HeadlineContent>
          <Text style={{ typography: 'titleMedium' }}>{label}</Text>
        </ListItem.HeadlineContent>
        <ListItem.SupportingContent>
          <Text>{detail}</Text>
        </ListItem.SupportingContent>
        {chevron ? (
          <ListItem.TrailingContent>
            <Icon source={CHEVRON} tint={colors.textMuted} size={20} />
          </ListItem.TrailingContent>
        ) : null}
      </ListItem>
      <Divider />
    </>
  );
}

/** A list divider, inset like Android Settings. */
function Divider() {
  return <HorizontalDivider color={colors.border} modifiers={[padding(16, 0, 16, 0)]} />;
}

const styles = StyleSheet.create({ host: { flex: 1 } });
