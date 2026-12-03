/**
 * Shared SkSL for the loading veils. Every veil shader gets the same uniforms:
 * res (size in points), time (ms), reveal (-0.15 → 1.1 while dissolving), and
 * colA/colB (the slide's palette).
 */
export const VEIL_HEADER = `
uniform float2 res;
uniform float time;
uniform float reveal;
uniform float3 colA;
uniform float3 colB;

float hash(float2 p) { return fract(sin(dot(p, float2(127.1, 311.7))) * 43758.5453); }

float noise(float2 p) {
  float2 i = floor(p);
  float2 f = fract(p);
  float2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + float2(1.0, 0.0)), u.x),
             mix(hash(i + float2(0.0, 1.0)), hash(i + float2(1.0, 1.0)), u.x), u.y);
}

float fbm(float2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = p * 2.03 + float2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}

const float3 BASE = float3(0.043, 0.043, 0.063);
`;
