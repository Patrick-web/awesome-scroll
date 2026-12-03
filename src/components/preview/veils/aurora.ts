import { VEIL_HEADER } from './common';

/**
 * Aurora: domain-warped noise makes slow, flowing bands; a second field picks
 * which palette colour each band takes. Moving film grain on top.
 * Dissolve: a third noise field is the threshold map; as `reveal` rises,
 * pixels below it turn transparent, with a glowing edge where they burn away.
 */
export const AURORA = `${VEIL_HEADER}
half4 main(float2 xy) {
  float2 uv = xy / res.y;
  float t = time * 0.00011;

  float2 q = float2(fbm(uv * 1.5 + float2(0.0, t)), fbm(uv * 1.5 + float2(5.2, -t * 0.8)));
  float n = fbm(uv * 1.7 + q * 1.8 + float2(t * 0.6, t * 0.35));
  // fbm clusters around 0.5; stretch it so bands are clearly lit or dark.
  float m = smoothstep(0.42, 0.60, n);

  float h = fbm(uv * 1.1 + q.yx * 1.3 + float2(-t * 0.5, t * 0.7) + 7.3);
  // A narrow blend keeps each band one clean colour instead of a muddy average.
  float3 hue = mix(colA, colB, smoothstep(0.44, 0.56, h));
  float3 col = mix(BASE, hue * 0.95, m);
  col += hue * m * m * 0.45;
  // Darker towards the bottom, where the title and description sit.
  col *= mix(1.0, 0.5, smoothstep(0.55, 1.0, xy.y / res.y));
  col += (hash(xy + fract(time * 0.0007) * 113.0) - 0.5) * 0.05;

  float d = fbm(xy / res.y * 4.5 + 3.1);
  float edge = 0.07;
  float a = smoothstep(reveal, reveal + edge, d);
  float glow = (1.0 - smoothstep(0.0, edge, abs(d - reveal - edge * 0.5))) * smoothstep(-0.15, 0.05, reveal);
  float3 hot = mix(mix(colA, colB, 0.5), float3(1.0, 0.95, 0.9), 0.45);

  float outA = max(a, glow * (1.0 - a) * 0.9);
  float3 rgb = col * a + hot * glow * (1.0 - a) * 0.9;
  return half4(half3(rgb), half(outA));
}
`;
