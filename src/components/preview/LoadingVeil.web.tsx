/**
 * Web: no loading veil. Skia on web needs CanvasKit (a WebAssembly download),
 * which isn't worth it for this; slides keep their placeholder card and fade.
 */
export function LoadingVeil(_props: { palette: readonly [string, string]; revealed: boolean; active: boolean }) {
  return null;
}
