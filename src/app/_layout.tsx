import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { DialogHost } from '@/components/DialogHost';
import { ShareIntentHandler } from '@/components/ShareIntentHandler';
import { FONT_FAMILIES } from '@/constants/fontFaces';
import { colors, fonts } from '@/constants/theme';
import { hydrate, useStore } from '@/lib/store';

const theme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: colors.background, card: colors.background, primary: colors.accent },
};

/** Native header for the settings screens. */
const settingsHeader = {
  headerShown: true,
  headerStyle: { backgroundColor: colors.background },
  headerTintColor: colors.text,
  headerTitleStyle: { fontFamily: fonts.mono, fontWeight: '700' as const },
  headerShadowVisible: false,
};

export default function RootLayout() {
  // Fonts are bundled assets, so this takes a frame or two. If they fail, carry on with system fonts.
  const [fontsLoaded, fontError] = useFonts(FONT_FAMILIES);
  useEffect(() => {
    void hydrate();
  }, []);

  // Settings (such as the start tab) are needed before the first screen; reading them takes a moment.
  const { ready } = useStore();
  if ((!fontsLoaded && !fontError) || !ready) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={theme}>
        <StatusBar style="light" />
        <ShareIntentHandler />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="topic/[owner]/[repo]" />
          <Stack.Screen name="readme" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="browser" options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom' }} />
          <Stack.Screen
            name="settings/index"
            options={{ ...settingsHeader, title: 'Settings', headerBackTitle: 'Saved' }}
          />
          <Stack.Screen name="settings/[section]" options={{ ...settingsHeader, headerBackTitle: 'Settings' }} />
        </Stack>
        <DialogHost />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
