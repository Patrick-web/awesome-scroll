import { SOLAR } from './generated/solarIcons';

/**
 * An icon by name. Every icon is from the Solar set, "Broken" style (filled "Bold" for the saved
 * state), the same on iOS, Android and web. Add one in scripts/gen-icons.mjs, then `npm run gen:icons`.
 */
export type IconName = keyof typeof SOLAR;

/** Every icon the app uses. No emoji or text glyphs. */
export const ICON = Object.fromEntries(Object.keys(SOLAR).map((k) => [k, k])) as { [K in IconName]: K };
