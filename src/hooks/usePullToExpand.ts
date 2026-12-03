import { Platform } from 'react-native';
import { usePanGesture, type PanGestureConfig } from 'react-native-gesture-handler';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { runOnJS, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';

/**
 * How far (points) a pull has to travel to fully open. Longer than the grid's extra height, so the
 * list below moves a little slower than the finger and never scrolls under it.
 */
const PULL_DISTANCE = 200;
/** Let go past this much of the way (or flick down) and it opens; otherwise it closes. */
const OPEN_AT = 0.4;
const FLICK_VELOCITY = 900;

/**
 * A pull down from the top of a list that drives `progress` (0..1) with the finger, like a large
 * header stretching. Releasing never leaves it half way: it snaps open (`onOpen`) or springs shut.
 * Pass `atTop` from the list's scroll handler; the returned gesture goes on a `GestureDetector`
 * around the list, and the list's scroll view must be simultaneous with it.
 */
export function usePullToExpand({
  progress,
  expanded,
  onOpen,
}: {
  progress: SharedValue<number>;
  /** Already open: pulls do nothing (the screen collapses it on scroll). */
  expanded: boolean;
  onOpen: () => void;
}) {
  const atTop = useSharedValue(true);
  const tracking = useSharedValue(false);
  // Read inside the gesture rather than toggling `enabled`: changing the gesture's config re-attaches
  // it to the scroll view, which cuts a scroll in progress short.
  const open = useSharedValue(expanded);
  useEffect(() => {
    open.set(expanded);
  }, [expanded, open]);

  // The gesture must keep one identity: a new config re-links it to the scroll view, which stops a
  // scroll in progress. So the config is memoised, and onOpen is read through a ref.
  const onOpenRef = useRef(onOpen);
  useEffect(() => {
    onOpenRef.current = onOpen;
  });
  const callOpen = useCallback(() => onOpenRef.current(), []);

  const config = useMemo<PanGestureConfig>(
    () => ({
      enabled: Platform.OS !== 'web',
      // Downward drags only; sideways ones (the chip pages) and upward scrolls are left alone.
      activeOffsetY: 10,
      failOffsetY: -10,
      failOffsetX: [-24, 24],
      onActivate: () => {
        'worklet';
        tracking.set(atTop.get() && !open.get());
      },
      onUpdate: (e) => {
        'worklet';
        if (!tracking.get()) return;
        progress.set(Math.min(1, Math.max(0, e.translationY / PULL_DISTANCE)));
      },
      onDeactivate: (e) => {
        'worklet';
        if (!tracking.get()) return;
        tracking.set(false);
        if (progress.get() >= OPEN_AT || (progress.get() > 0.1 && e.velocityY > FLICK_VELOCITY)) runOnJS(callOpen)();
        else progress.set(withTiming(0, { duration: 180 }));
      },
      onFinalize: () => {
        'worklet';
        // Cancelled (another gesture took over): never leave it half open.
        if (tracking.get()) {
          tracking.set(false);
          progress.set(withTiming(0, { duration: 180 }));
        }
      },
    }),
    [atTop, callOpen, open, progress, tracking],
  );
  const gesture = usePanGesture(config);

  return { gesture, atTop };
}
