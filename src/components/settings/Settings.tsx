import { router } from 'expo-router';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '@/constants/theme';
import { VEIL_LABELS, VEIL_STYLES } from '@/constants/veil';
import { setStartTab, setVeil, START_TAB_LABELS, START_TABS, useStore } from '@/lib/store';

import { APP_VERSION, confirmClearCache, confirmResetSeen, CREDITS, REPO_URL } from './actions';
import { SECTION_TITLES, useSectionSummaries, type SettingsSection } from './sections';

/** Web has no browsing or haptics settings: links open in a new tab and there's no vibration. */
const WEB_SECTIONS: SettingsSection[] = ['general', 'feed', 'data', 'about'];

export function SettingsHome() {
  const summaries = useSectionSummaries();
  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      {WEB_SECTIONS.map((s) => (
        <Row
          key={s}
          label={SECTION_TITLES[s]}
          detail={s === 'feed' ? summaries.feed.split(',')[0] : summaries[s]}
          onPress={() => router.push({ pathname: '/settings/[section]', params: { section: s } })}
        />
      ))}
    </ScrollView>
  );
}

export function SettingsSectionScreen({ section }: { section: SettingsSection }) {
  const { startTab, veil } = useStore();
  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      {section === 'general'
        ? START_TABS.map((t) => (
            <Row key={t} label={START_TAB_LABELS[t]} on={startTab === t} onPress={() => setStartTab(t)} />
          ))
        : null}
      {section === 'feed'
        ? VEIL_STYLES.map((v) => <Row key={v} label={VEIL_LABELS[v]} on={veil === v} onPress={() => setVeil(v)} />)
        : null}
      {section === 'data' ? (
        <>
          <Row label="Reset seen history" onPress={confirmResetSeen} />
          <Row label="Clear cached lists" onPress={confirmClearCache} />
        </>
      ) : null}
      {section === 'about' ? (
        <>
          <Row label="Version" detail={APP_VERSION} />
          <Row label="Source code on GitHub" onPress={() => void Linking.openURL(REPO_URL)} />
          <Text style={styles.footer}>{CREDITS}</Text>
        </>
      ) : null}
    </ScrollView>
  );
}

function Row({ label, detail, on, onPress }: { label: string; detail?: string; on?: boolean; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={styles.row} accessibilityRole="button">
      <View style={styles.rowText}>
        <Text style={styles.label}>{label}</Text>
        {detail ? <Text style={styles.detail}>{detail}</Text> : null}
      </View>
      {on ? <Text style={styles.check}>Selected</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingTop: 88, gap: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    backgroundColor: colors.surface,
    borderRadius: 10,
  },
  rowText: { flex: 1, gap: 2 },
  label: { fontFamily: fonts.sans, fontSize: 16, color: colors.text },
  detail: { fontFamily: fonts.sans, fontSize: 13, color: colors.textMuted },
  check: { fontFamily: fonts.mono, fontSize: 13, color: colors.accent },
  footer: { fontFamily: fonts.sans, fontSize: 13, color: colors.textMuted, marginTop: 8 },
});
