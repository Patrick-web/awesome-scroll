import { Button, Column, Host, Text } from '@expo/ui';
import { StyleSheet, View } from 'react-native';

import { colors, fonts } from '@/constants/theme';

type Props = { url: string; title?: string; onClose: () => void };

/**
 * Web fallback. Most sites forbid being shown inside another page
 * (X-Frame-Options / CSP), so web opens links in a new tab instead. Cards call
 * `openLink`, which never routes here on web; this covers direct visits to
 * /browser?url=…
 */
export function InAppBrowser({ url, title, onClose }: Props) {
  return (
    <View style={styles.root}>
      <Host matchContents colorScheme="dark" seedColor={colors.accent}>
        <Column spacing={12} alignment="center">
          <Text textStyle={{ fontFamily: fonts.mono, fontSize: 18, fontWeight: '700', color: colors.text }}>
            {title || url}
          </Text>
          <Button label="Open in new tab" onPress={() => window.open(url, '_blank', 'noopener,noreferrer')} />
          <Button label="Close" variant="text" onPress={onClose} />
        </Column>
      </Host>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: colors.background },
});
