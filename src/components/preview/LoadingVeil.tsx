import { Canvas, Fill, Shader, Skia, useClock, type SkRuntimeEffect } from '@shopify/react-native-skia';
import { memo, useEffect, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { Easing, useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';

import type { VeilStyle } from '@/constants/veil';
import { useStore } from '@/lib/store';

import { AURORA } from './veils/aurora';
import { SCANLINES } from './veils/scanlines';

/** How long the dissolve takes once the page is ready. */
const REVEAL_MS = 750;
/** Give up on a page that never paints and dissolve to the placeholder card. */
const GIVE_UP_MS = 12_000;

/** Compiled once per style. */
const EFFECTS: Record<VeilStyle, SkRuntimeEffect | null> = {
  aurora: Skia.RuntimeEffect.Make(AURORA),
  scanlines: Skia.RuntimeEffect.Make(SCANLINES),
};

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1, 7), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

type Props = {
  /** The slide's two aurora colours (`auroraFor(id)`), so each slide looks different. */
  palette: readonly [string, string];
  /** The live preview has painted (or there is none): dissolve away. */
  revealed: boolean;
  /** Only the slide on screen counts towards giving up. */
  active: boolean;
};

/**
 * Drawn over a slide while its README or website loads, then dissolves into
 * it. The style (aurora or scanlines) is a setting on the Saved tab. Unmounts itself once the dissolve has finished, so finished slides cost
 * nothing. Never shown for slides that were ready before you got there.
 */
export const LoadingVeil = memo(function LoadingVeil({ palette, revealed, active }: Props) {
  const effect = EFFECTS[useStore().veil];
  const [size, setSize] = useState({ width: 0, height: 0 });
  // Ready before the veil was ever needed: don't show it at all.
  const [done, setDone] = useState(revealed);
  const [gaveUp, setGaveUp] = useState(false);
  const open = revealed || gaveUp;

  const clock = useClock();
  const reveal = useSharedValue(-0.15);

  // A site is unloaded when you leave its slide; coming back loads it again.
  const [wasOpen, setWasOpen] = useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (!open) setDone(false);
  }
  useEffect(() => {
    if (!open) reveal.value = -0.15;
  }, [open, reveal]);

  useEffect(() => {
    if (!active || open) return;
    const t = setTimeout(() => setGaveUp(true), GIVE_UP_MS);
    return () => clearTimeout(t);
  }, [active, open]);

  useEffect(() => {
    if (!open || done) return;
    reveal.value = withTiming(1.1, { duration: REVEAL_MS, easing: Easing.out(Easing.quad) });
    const t = setTimeout(() => setDone(true), REVEAL_MS + 50);
    return () => clearTimeout(t);
  }, [open, done, reveal]);

  const colA = hexToRgb(palette[0]);
  const colB = hexToRgb(palette[1]);
  const uniforms = useDerivedValue(() => ({
    res: [size.width || 1, size.height || 1],
    time: clock.value,
    reveal: reveal.value,
    colA,
    colB,
  }));

  if (done || !effect) return null;

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width !== size.width || height !== size.height) setSize({ width, height });
  };

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" onLayout={onLayout}>
      {size.width > 0 && (
        <Canvas style={StyleSheet.absoluteFill}>
          <Fill>
            <Shader source={effect} uniforms={uniforms} />
          </Fill>
        </Canvas>
      )}
    </View>
  );
});
