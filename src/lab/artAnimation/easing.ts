/** Pure easing helpers. Deterministic, allocation-free, no DOM. */
export const clamp01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const easeOutCubic = (t: number): number => 1 - Math.pow(1 - clamp01(t), 3);
export const easeInCubic = (t: number): number => Math.pow(clamp01(t), 3);
export const easeInOutSine = (t: number): number => -(Math.cos(Math.PI * clamp01(t)) - 1) / 2;
export const easeOutBack = (t: number, s = 1.4): number => {
  const x = clamp01(t) - 1;
  return 1 + x * x * ((s + 1) * x + s);
};
/** Damped spring settling from 1 toward 0 (overshoot then rest). */
export const dampedOscillation = (t: number, freqHz = 3, decay = 5): number =>
  Math.exp(-decay * Math.max(0, t)) * Math.cos(2 * Math.PI * freqHz * Math.max(0, t));
/** Map t within [a,b] to 0..1. */
export const segment = (t: number, a: number, b: number): number => clamp01((t - a) / (b - a));
/** Deterministic PRNG (mulberry32). Never use Math.random in presentation timelines. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
