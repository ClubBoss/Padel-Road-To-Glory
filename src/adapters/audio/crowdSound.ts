/** Original project audio: a small audience clapping behind the glass, synthesized. No sampled recordings. */
export const CROWD_SAMPLE_RATE = 24_000;
export type CrowdReaction = 'polite' | 'warm' | 'big';

const SHAPE: Readonly<Record<CrowdReaction, { people: number; seconds: number }>> = {
  polite: { people: 5, seconds: 1.1 },
  warm: { people: 14, seconds: 1.8 },
  big: { people: 30, seconds: 2.8 },
};

/** Every listener claps at an own steady pace that slackens; the hands of each sound a little different. */
export function buildApplause(kind: CrowdReaction): Float32Array<ArrayBuffer> {
  const { people, seconds } = SHAPE[kind];
  const out = new Float32Array(Math.round(CROWD_SAMPLE_RATE * seconds));
  let state = people * 7919;
  const random = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 0x100000000;
  for (let person = 0; person < people; person++) {
    const near = 0.35 + random() * 0.65, period = 0.19 + random() * 0.1;
    // A band of noise around 1-2.4 kHz: cupped palms, and the part of a clap that a phone speaker plays.
    const centre = 1000 + random() * 1400, r = 0.9, a1 = 2 * r * Math.cos(2 * Math.PI * centre / CROWD_SAMPLE_RATE);
    for (let at = 0.02 + random() * 0.22; at < seconds - 0.05; at += period * (0.92 + random() * 0.16)) {
      const from = Math.round(at * CROWD_SAMPLE_RATE);
      const loud = near * (0.7 + random() * 0.3) * Math.max(0, 1 - at / seconds) ** 0.8;
      let y1 = 0, y2 = 0;
      for (let i = 0; i < 480 && from + i < out.length; i++) {
        const y = (random() * 2 - 1) * Math.exp(-i / 70) * Math.min(1, i / 6) + a1 * y1 - r * r * y2;
        y2 = y1; y1 = y;
        out[from + i]! += y * loud;
      }
    }
  }
  let peak = 1e-6;
  for (const v of out) peak = Math.max(peak, Math.abs(v));
  const release = CROWD_SAMPLE_RATE * 0.2;
  for (let i = 0; i < out.length; i++) out[i] = out[i]! / peak * Math.min(1, (out.length - 1 - i) / release);
  return out;
}
