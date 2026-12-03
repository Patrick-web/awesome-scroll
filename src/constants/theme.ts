/** Dark, TikTok-like palette. */
export const colors = {
  background: '#0B0B10',
  surface: '#16161F',
  surfaceRaised: '#20202C',
  border: '#2A2A38',
  text: '#F5F5FA',
  textMuted: '#A0A0B4',
  textFaint: '#6B6B80',
  accent: '#FF3D71',
  accentSoft: '#FF3D7133',
  link: '#5AC8FA',
} as const;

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
