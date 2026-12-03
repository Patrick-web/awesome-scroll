import type { AndroidSymbol } from 'expo-symbols';
import type { SFSymbol } from 'sf-symbols-typescript';

/** An icon by name: an SF Symbol on iOS, a Material Symbol on Android and web. */
export type IconName = { ios: SFSymbol; material: AndroidSymbol };

/** Every icon the app uses. No emoji or text glyphs. */
export const ICON = {
  close: { ios: 'xmark', material: 'close' },
  back: { ios: 'chevron.left', material: 'chevron_left' },
  forward: { ios: 'chevron.right', material: 'chevron_right' },
  reload: { ios: 'arrow.clockwise', material: 'refresh' },
  share: { ios: 'square.and.arrow.up', material: 'share' },
  browser: { ios: 'safari', material: 'open_in_browser' },
  github: { ios: 'chevron.left.forwardslash.chevron.right', material: 'code' },
  save: { ios: 'heart', material: 'favorite' },
  saved: { ios: 'heart.fill', material: 'favorite' },
  expand: { ios: 'arrow.up.left.and.arrow.down.right', material: 'open_in_full' },
  follow: { ios: 'plus', material: 'add' },
  following: { ios: 'checkmark', material: 'check' },
  random: { ios: 'dice', material: 'casino' },
  paste: { ios: 'doc.on.clipboard', material: 'content_paste' },
  link: { ios: 'link', material: 'link' },
  search: { ios: 'magnifyingglass', material: 'search' },
  clear: { ios: 'xmark.circle.fill', material: 'cancel' },
} as const satisfies Record<string, IconName>;
