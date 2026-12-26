/** Original project audio: a small audience clapping behind the glass, synthesized. No sampled recordings. */
export const CROWD_SAMPLE_RATE = 24_000;
export type CrowdReaction = 'polite' | 'warm' | 'big' | /** Only a new title. */ 'roar';

const SHAPE: Readonly<Record<CrowdReaction, { people: number; seconds: number }>> = {
  polite: { people: 5, seconds: 1.1 },
  warm: { people: 14, seconds: 1.8 },
  big: { people: 30, seconds: 2.8 },
  roar: { people: 54, seconds: 5.2 },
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
  if (kind === 'roar') cheer(out, seconds, random);
  let peak = 1e-6;
  for (const v of out) peak = Math.max(peak, Math.abs(v));
  const release = CROWD_SAMPLE_RATE * 0.2;
  for (let i = 0; i < out.length; i++) out[i] = out[i]! / peak * Math.min(1, (out.length - 1 - i) / release);
  return out;
}

/** Many voices at once: noise through the two resonances of an open "ah", swelling twice. It lies under the hands. */
function cheer(out: Float32Array, seconds: number, random: () => number): void {
  let clap = 1e-6;
  for (const v of out) clap = Math.max(clap, Math.abs(v));
  const voice = new Float32Array(out.length);
  let loud = 1e-6;
  for (const [centre, share] of [[760, 1], [1240, .8], [2500, .25]] as const) {
    const r = .985, a1 = 2 * r * Math.cos(2 * Math.PI * centre / CROWD_SAMPLE_RATE);
    let y1 = 0, y2 = 0;
    for (let i = 0; i < voice.length; i++) {
      const y = (random() * 2 - 1) * (1 - r) + a1 * y1 - r * r * y2;
      y2 = y1; y1 = y; voice[i]! += y * share;
    }
  }
  for (let i = 0; i < voice.length; i++) {
    const t = i / CROWD_SAMPLE_RATE, swell = Math.min(1, t / .35) * Math.max(0, 1 - t / seconds) ** .7 * (.72 + .28 * Math.cos((t - .5) * 2.6));
    voice[i]! *= swell; loud = Math.max(loud, Math.abs(voice[i]!));
  }
  for (let i = 0; i < out.length; i++) out[i]! += voice[i]! / loud * clap * .7;
}

/** Three seconds of a hall that whispers, made to loop: breath through two open vowels, no word in it. */
export function buildHush(): Float32Array<ArrayBuffer> {
  const length = CROWD_SAMPLE_RATE * 3, fade = CROWD_SAMPLE_RATE / 2, raw = new Float32Array(length + fade);
  let state = 4441;
  const random = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 0x100000000;
  for (const [centre, share, pace] of [[620, 1, 2.1], [1150, .7, 3.3], [2100, .22, 4.7]] as const) {
    const r = .97, a1 = 2 * r * Math.cos(2 * Math.PI * centre / CROWD_SAMPLE_RATE);
    let y1 = 0, y2 = 0;
    for (let i = 0; i < raw.length; i++) {
      const y = (random() * 2 - 1) * (1 - r) + a1 * y1 - r * r * y2;
      y2 = y1; y1 = y; raw[i]! += y * share * (.75 + .25 * Math.sin(2 * Math.PI * pace * i / CROWD_SAMPLE_RATE + centre));
    }
  }
  const out = raw.slice(0, length);
  // The tail beyond the loop is laid over its beginning, so the loop has no seam.
  for (let i = 0; i < fade; i++) { const t = i / fade; out[i] = raw[i]! * Math.sqrt(t) + raw[length + i]! * Math.sqrt(1 - t); }
  let peak = 1e-6;
  for (const v of out) peak = Math.max(peak, Math.abs(v));
  for (let i = 0; i < length; i++) out[i] = out[i]! / peak;
  return out;
}
