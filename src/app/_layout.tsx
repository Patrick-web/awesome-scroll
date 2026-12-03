import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { DialogHost } from '@/components/DialogHost';
import { ShareIntentHandler } from '@/components/ShareIntentHandler';
import { FONT_FAMILIES } from '@/constants/fontFaces';
import { colors } from '@/constants/theme';
import { hydrate } from '@/lib/store';

const theme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: colors.background, card: colors.background, primary: colors.accent },
};

export default function RootLayout() {
  // Fonts are bundled assets, so this takes a frame or two. If they fail, carry on with system fonts.
  const [fontsLoaded, fontError] = useFonts(FONT_FAMILIES);
  useEffect(() => {
    void hydrate();
  }, []);

  if (!fontsLoaded && !fontError) return null;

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
      <DialogHost />
    </ThemeProvider>
  );
}
