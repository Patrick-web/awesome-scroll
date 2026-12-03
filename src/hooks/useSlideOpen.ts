import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

/** Give up on a page that never paints and open the slide anyway. */
const GIVE_UP_MS = 12_000;

/**
 * Whether a slide is "open": its live preview has painted (or there is none), or it took too long.
 * Drives both the loading veil's dissolve and the overlay's entrance, so they move together.
 * Always open on web, which has no veil.
 *
 * @param revealed the preview has painted, or failed
 * @param active the slide is on screen (only then does the give-up timer run)
 */
export function useSlideOpen(revealed: boolean, active: boolean): boolean {
  const [gaveUp, setGaveUp] = useState(false);
  const open = revealed || gaveUp;

  // A site is unloaded when you leave its slide; coming back loads it again, so start over.
  const [wasRevealed, setWasRevealed] = useState(revealed);
  if (wasRevealed !== revealed) {
    setWasRevealed(revealed);
    if (!revealed) setGaveUp(false);
  }

  useEffect(() => {
    if (!active || open) return;
    const t = setTimeout(() => setGaveUp(true), GIVE_UP_MS);
    return () => clearTimeout(t);
  }, [active, open]);

  return Platform.OS === 'web' || open;
}
