import { VEIL_HEADER } from './common';

/**
 * Scanlines: a CRT-style screen in the slide's palette. Fine horizontal lines,
 * slow rolling bands, a bright sweep travelling down, and the rare row that
 * flickers or slips sideways. Kept slow and calm so the title over it stays easy to read.
 * Dissolve: the screen switches off row by row (roughly top to bottom, with
 * scatter); each row flashes bright as it goes.
 */
export const SCANLINES = `${VEIL_HEADER}
const float ROW = 5.0;

half4 main(float2 xy) {
  float2 uv = xy / res;
  float t = time * 0.001;
  float row = floor(xy.y / ROW);

  // Occasional rows slip sideways for a frame or two.
  float tick = floor(t * 5.0);
  float slip = step(0.993, hash(float2(row, tick))) * (hash(float2(tick, row)) - 0.5) * 24.0;
  float x = xy.x + slip;

  float3 hue = mix(colA, colB, clamp(uv.y + 0.18 * sin(t * 0.25 + x / res.x * 3.0), 0.0, 1.0));

  // 1.5pt lines with 1.5pt gaps.
  float line = 0.45 + 0.55 * smoothstep(0.2, 0.8, 0.5 + 0.5 * sin(xy.y * 3.14159 / 1.5));
  float roll = 0.5 + 0.5 * sin((uv.y - t * 0.08) * 14.0);
  float sweep = exp(-pow((uv.y - fract(t * 0.12) * 1.3 + 0.15) * 9.0, 2.0));
  float flicker = 0.96 + 0.04 * hash(float2(tick, 3.0));
  float hot = step(0.997, hash(float2(row, tick + 0.5)));

  float lum = (0.16 + 0.22 * roll + 0.85 * sweep) * line * flicker;
  float3 col = BASE + hue * lum + hue * hot * 0.45;
  // A faint colour fringe on the sweep.
  col.r += sweep * 0.06 * line;
  col.b += exp(-pow((uv.y - fract(t * 0.12) * 1.3 + 0.13) * 9.0, 2.0)) * 0.06;

  float2 c = uv - 0.5;
  col *= 1.0 - dot(c, c) * 1.1;
  col *= mix(1.0, 0.55, smoothstep(0.6, 1.0, uv.y));
  // Kept dim overall, and dimmer still across the middle, where the slide's title waits.
  col *= 0.68 * mix(0.6, 1.0, smoothstep(0.06, 0.28, abs(uv.y - 0.5)));
  col += (hash(xy + fract(time * 0.0007) * 113.0) - 0.5) * 0.04;

  // Each row switches off at its own moment: mostly by height, partly random.
  float rowT = uv.y * 0.7 + hash(float2(row, 7.0)) * 0.3;
  float edge = 0.05;
  float a = smoothstep(reveal, reveal + edge, rowT);
  float flash = (1.0 - smoothstep(0.0, edge, abs(rowT - reveal))) * smoothstep(-0.15, 0.05, reveal) * line;
  float3 white = mix(mix(colA, colB, uv.y), float3(1.0), 0.6);

  float outA = max(a, flash * (1.0 - a) * 0.85);
  float3 rgb = col * a + white * flash * (1.0 - a) * 0.85;
  return half4(half3(rgb), half(outA));
}
`;
