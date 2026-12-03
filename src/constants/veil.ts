/** Loading animations a slide can show while its page loads. Switch on the Saved tab; the first is the default. */
export const VEIL_STYLES = ['scanlines', 'aurora'] as const;
export type VeilStyle = (typeof VEIL_STYLES)[number];

export const VEIL_LABELS: Record<VeilStyle, string> = { aurora: 'Aurora', scanlines: 'Scanlines' };

export function nextVeil(v: VeilStyle): VeilStyle {
  return VEIL_STYLES[(VEIL_STYLES.indexOf(v) + 1) % VEIL_STYLES.length];
}
