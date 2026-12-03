import { Platform, PlatformColor, type ColorValue } from 'react-native';

/**
 * The brand palette (dark, TikTok-like) as hex strings. Use `colors` for styling; use these only
 * where a real string is needed: shaders, HTML/CSS, colour maths (Expo UI `seedColor`).
 */
export const hexColors = {
  background: '#0B0B10',
  surface: '#16161F',
  surfaceRaised: '#20202C',
  border: '#2A2A38',
  text: '#F5F5FA',
  textMuted: '#A0A0B4',
  textFaint: '#6B6B80',
  accent: '#FF3D71',
  /** Text and icons drawn on an `accent` fill. */
  onAccent: '#FFFFFF',
  accentSoft: '#FF3D7133',
  link: '#5AC8FA',
} as const;

type ColorToken = keyof typeof hexColors;

/** Android 12+ exposes the wallpaper-based Material You palettes as system colours. */
export const materialYou = Platform.OS === 'android' && typeof Platform.Version === 'number' && Platform.Version >= 31;

const sys = (name: string) => PlatformColor(`@android:color/${name}`);

/**
 * App colours. On Android 12+ they follow the user's wallpaper (Material You, dark scheme tones);
 * elsewhere they're the brand palette.
 */
export const colors: Record<ColorToken, ColorValue> = materialYou
  ? {
      background: sys('system_neutral1_900'), // tone 10
      surface: sys('system_neutral1_800'), // tone 20
      surfaceRaised: sys('system_neutral2_800'),
      border: sys('system_neutral2_700'), // outline variant
      text: sys('system_neutral1_100'), // on surface
      textMuted: sys('system_neutral2_200'), // on surface variant
      textFaint: sys('system_neutral2_400'), // outline
      accent: sys('system_accent1_200'), // primary
      onAccent: sys('system_accent1_800'), // on primary
      accentSoft: sys('system_accent1_700'), // primary container
      link: sys('system_accent3_200'), // tertiary
    }
  : hexColors;

/**
 * Font families, registered in the root layout. Mono (JetBrains Mono) for display text:
 * titles, labels, chips, counts, hosts. Sans (Google Sans Flex) for reading text: descriptions
 * and body copy. Both carry real weights 400 to 800, so use `fontWeight` as usual.
 */
export const fonts = { mono: 'Mono', sans: 'Sans' } as const;

/** Card backgrounds for links without a GitHub preview image. Picked by hashing the URL. */
export const cardTints = ['#2B1B4A', '#14324A', '#3A1F2B', '#1B3A2E', '#3A2E14', '#24243F'] as const;

/** Two-colour palettes for the loading aurora, picked per slide by `auroraFor`. */
export const auroraPalettes = [
  ['#7B2FF7', '#00C2FF'], // violet → cyan
  ['#FF3D71', '#FFB547'], // pink → amber
  ['#00E0A4', '#2F6BFF'], // mint → blue
  ['#C13CFF', '#FF6B3D'], // magenta → orange
  ['#14B8A6', '#A3E635'], // teal → lime
  ['#3D5AFE', '#F72585'], // indigo → hot pink
  ['#FF8A00', '#E100FF'], // orange → purple
  ['#00F5D4', '#9B5DE5'], // aqua → lavender
] as const;

export function auroraFor(seed: string): readonly [string, string] {
  return auroraPalettes[hash(seed) % auroraPalettes.length];
}

function hash(seed: string): number {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function tintFor(seed: string): string {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0;
  return cardTints[Math.abs(h) % cardTints.length];
}
