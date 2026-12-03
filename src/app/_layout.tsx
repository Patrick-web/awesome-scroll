import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { ShareIntentHandler } from '@/components/ShareIntentHandler';
import { colors } from '@/constants/theme';
import { hydrate } from '@/lib/store';

const theme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: colors.background, card: colors.background, primary: colors.accent },
};

export default function RootLayout() {
  useEffect(() => {
    void hydrate();
  }, []);

  return (
    <ThemeProvider value={theme}>
      <StatusBar style="light" />
      <ShareIntentHandler />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="topic/[owner]/[repo]" />
        <Stack.Screen name="readme" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="browser" options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom' }} />
      </Stack>
    </ThemeProvider>
  );
}
