/** Original project audio, synthesized from short material responses. No sampled recordings. */
export type CourtImpactKind = 'racket' | 'hard_racket' | 'smash' | 'soft_racket' | 'glass' | 'mesh' | 'turf' | 'net' | 'step';

export interface CourtImpact {
  readonly kind: CourtImpactKind;
  readonly strength: number;
  /** Optional stereo location. Centre is also the fallback on mono/older outputs. */
  readonly pan?: number;
  /** Optional listener distance gain, independent of contact strength and pitch. */
  readonly distanceGain?: number;
  /** Career World: a wide step from a touch to a full hit, and no two strokes in a row quite the same. */
  readonly dynamic?: boolean;
}

export const IMPACT_SAMPLE_RATE = 24_000;
const TAU = 2 * Math.PI;

interface ImpactProfile {
  readonly ms: number;
  readonly decay: number;
  readonly noise: number;
  readonly cutoff: number;
  readonly modes: readonly [frequency: number, weight: number, decay: number][];
}

// Damped material resonances plus broadband strike noise. Softer materials have
// faster, darker responses. Racket speed changes the mix and playback pitch.
const PROFILES: Readonly<Record<CourtImpactKind, ImpactProfile>> = {
  racket: { ms: 74, decay: 118, noise: 0.62, cutoff: 3900, modes: [[245, 0.45, 100], [515, 0.32, 133], [908, 0.16, 181]] },
  hard_racket: { ms: 91, decay: 107, noise: 0.91, cutoff: 6400, modes: [[188, 0.64, 67], [420, 0.27, 116], [1068, 0.34, 169]] },
  smash: { ms: 168, decay: 52, noise: 1, cutoff: 6800, modes: [[122, 0.8, 30], [204, 0.6, 38], [470, 0.3, 80], [1180, 0.36, 120]] },
  soft_racket: { ms: 61, decay: 139, noise: 0.34, cutoff: 2400, modes: [[303, 0.34, 113], [690, 0.19, 190]] },
  glass: { ms: 158, decay: 145, noise: 0.36, cutoff: 4950, modes: [[669, 0.30, 42], [975, 0.30, 38], [1748, 0.23, 54], [2519, 0.11, 62]] },
  // Small dry wire rattle: much shorter than a glass ring, brighter than net fabric.
  mesh: { ms: 27, decay: 114, noise: 0.81, cutoff: 3400, modes: [[447, 0.44, 156], [1262, 0.29, 187], [1741, 0.18, 204]] },
  turf: { ms: 64, decay: 168, noise: 0.31, cutoff: 920, modes: [[166, 0.65, 103], [326, 0.18, 170]] },
  net: { ms: 109, decay: 60, noise: 0.85, cutoff: 770, modes: [[114, 0.35, 84], [281, 0.14, 108]] },
  step: { ms: 96, decay: 66, noise: 0.67, cutoff: 1220, modes: [[92, 0.35, 89], [197, 0.27, 116]] },
};

// A phone speaker plays almost nothing below about 500 Hz, where most of the energy of the profiles above lies. These keep
// the material order (soft touch, hit, smash; glass rings, wire rattles, cloth hisses, turf thuds) in the band a phone has.
const PHONE_PROFILES: typeof PROFILES = {
  racket: { ms: 74, decay: 104, noise: 0.5, cutoff: 4200, modes: [[640, 0.5, 92], [980, 0.42, 104], [1420, 0.16, 150]] },
  hard_racket: { ms: 112, decay: 74, noise: 1, cutoff: 8200, modes: [[560, 0.5, 60], [1240, 0.3, 82], [2350, 0.4, 88]] },
  // The crack of a full hit with a body under it, low for a phone but still in its band.
  smash: { ms: 210, decay: 46, noise: 0.9, cutoff: 6200, modes: [[540, 0.85, 21], [690, 0.5, 27], [1320, 0.3, 62], [2500, 0.3, 90]] },
  soft_racket: { ms: 52, decay: 190, noise: 0.12, cutoff: 2600, modes: [[720, 0.6, 128], [1080, 0.12, 190]] },
  glass: { ms: 240, decay: 170, noise: 0.24, cutoff: 7000, modes: [[1180, 0.24, 30], [1905, 0.34, 24], [3120, 0.3, 27], [4380, 0.14, 40]] },
  mesh: { ms: 120, decay: 34, noise: 0.95, cutoff: 9000, modes: [[2650, 0.12, 60], [3900, 0.16, 52], [5200, 0.12, 60]] },
  turf: { ms: 40, decay: 210, noise: 0.42, cutoff: 1500, modes: [[520, 0.5, 190], [830, 0.2, 230]] },
  net: { ms: 170, decay: 27, noise: 1, cutoff: 1500, modes: [[610, 0.1, 40]] },
  step: { ms: 60, decay: 120, noise: 0.7, cutoff: 1500, modes: [[560, 0.2, 150]] },
};

export function buildCourtImpulses(indoor = false, phone = false): ReadonlyMap<CourtImpactKind, Float32Array<ArrayBuffer>> {
  return new Map(Object.entries(phone ? PHONE_PROFILES : PROFILES).map(([kind, profile]) => {
    const dry = buildImpulse(profile);
    return [kind as CourtImpactKind, indoor && (kind === 'glass' || kind === 'smash' || kind.endsWith('racket'))
      ? indoorReflections(dry) : dry];
  }));
}

// Quiet early reflections from the enclosure. Bake them into the material
// response so each real contact still consumes one voice and stops on mute.
function indoorReflections(dry: Float32Array): Float32Array<ArrayBuffer> {
  const taps = [[18, .14], [34, .09], [56, .055]] as const;
  const wet = new Float32Array(dry.length + IMPACT_SAMPLE_RATE * 56 / 1000);
  wet.set(dry);
  for (const [ms, gain] of taps) {
    const delay = IMPACT_SAMPLE_RATE * ms / 1000;
    let reflection = 0;
    for (let i = 0; i < dry.length; i++) {
      reflection += (dry[i]! - reflection) * .42;
      wet[delay + i]! += reflection * gain * Math.min(1, (dry.length - 1 - i) / 120);
    }
  }
  return wet;
}

function buildImpulse(profile: ImpactProfile): Float32Array<ArrayBuffer> {
  const samples = new Float32Array(Math.round(IMPACT_SAMPLE_RATE * profile.ms / 1000));
  const noiseAlpha = 1 - Math.exp(-TAU * profile.cutoff / IMPACT_SAMPLE_RATE);
  let previousNoise = 0;
  let slowNoise = 0;
  let state = profile.cutoff;
  let peak = 0;
  for (let i = 0; i < samples.length; i += 1) {
    const t = i / IMPACT_SAMPLE_RATE;
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    previousNoise += noiseAlpha * ((state / 0x80000000 - 1) - previousNoise);
    slowNoise += 0.014 * (previousNoise - slowNoise);
    let signal = (previousNoise - slowNoise) * profile.noise * Math.exp(-t * profile.decay);
    for (const [frequency, weight, decay] of profile.modes) {
      signal += Math.sin(TAU * frequency * t) * Math.exp(-t * decay) * weight;
    }
    // A brief anti-click attack and a 7 ms release to zero at the buffer edge.
    samples[i] = signal * Math.min(1, i / 12, (samples.length - 1 - i) / 168);
    peak = Math.max(peak, Math.abs(samples[i]));
  }
  for (let i = 0; i < samples.length; i += 1) samples[i] /= peak;
  return samples;
}
