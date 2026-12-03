import { GoogleSansFlex_400Regular } from '@expo-google-fonts/google-sans-flex/400Regular';
import { GoogleSansFlex_500Medium } from '@expo-google-fonts/google-sans-flex/500Medium';
import { GoogleSansFlex_600SemiBold } from '@expo-google-fonts/google-sans-flex/600SemiBold';
import { GoogleSansFlex_700Bold } from '@expo-google-fonts/google-sans-flex/700Bold';
import { GoogleSansFlex_800ExtraBold } from '@expo-google-fonts/google-sans-flex/800ExtraBold';
import { JetBrainsMono_400Regular } from '@expo-google-fonts/jetbrains-mono/400Regular';
import { JetBrainsMono_500Medium } from '@expo-google-fonts/jetbrains-mono/500Medium';
import { JetBrainsMono_600SemiBold } from '@expo-google-fonts/jetbrains-mono/600SemiBold';
import { JetBrainsMono_700Bold } from '@expo-google-fonts/jetbrains-mono/700Bold';
import { JetBrainsMono_800ExtraBold } from '@expo-google-fonts/jetbrains-mono/800ExtraBold';
import type { FontFamilyDefinition } from 'expo-font';

import { fonts } from './theme';

/** Every face the app uses, grouped into the two families in `fonts` (one family name, real weights). */
export const FONT_FAMILIES: FontFamilyDefinition[] = [
  {
    fontFamily: fonts.mono,
    fontDefinitions: [
      { path: JetBrainsMono_400Regular, weight: 400, style: 'normal' },
      { path: JetBrainsMono_500Medium, weight: 500, style: 'normal' },
      { path: JetBrainsMono_600SemiBold, weight: 600, style: 'normal' },
      { path: JetBrainsMono_700Bold, weight: 700, style: 'normal' },
      { path: JetBrainsMono_800ExtraBold, weight: 800, style: 'normal' },
    ],
  },
  {
    fontFamily: fonts.sans,
    fontDefinitions: [
      { path: GoogleSansFlex_400Regular, weight: 400, style: 'normal' },
      { path: GoogleSansFlex_500Medium, weight: 500, style: 'normal' },
      { path: GoogleSansFlex_600SemiBold, weight: 600, style: 'normal' },
      { path: GoogleSansFlex_700Bold, weight: 700, style: 'normal' },
      { path: GoogleSansFlex_800ExtraBold, weight: 800, style: 'normal' },
    ],
  },
];
