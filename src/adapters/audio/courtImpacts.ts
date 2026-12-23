/** Original project audio, synthesized from short material responses. No sampled recordings. */
export type CourtImpactKind = 'racket' | 'hard_racket' | 'soft_racket' | 'glass' | 'mesh' | 'turf' | 'net' | 'step';

export interface CourtImpact {
  readonly kind: CourtImpactKind;
  readonly strength: number;
  /** Optional stereo location. Centre is also the fallback on mono/older outputs. */
  readonly pan?: number;
  /** Optional listener distance gain, independent of contact strength and pitch. */
  readonly distanceGain?: number;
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
  soft_racket: { ms: 61, decay: 139, noise: 0.34, cutoff: 2400, modes: [[303, 0.34, 113], [690, 0.19, 190]] },
  glass: { ms: 158, decay: 145, noise: 0.36, cutoff: 4950, modes: [[669, 0.30, 42], [975, 0.30, 38], [1748, 0.23, 54], [2519, 0.11, 62]] },
  // Small dry wire rattle: much shorter than a glass ring, brighter than net fabric.
  mesh: { ms: 27, decay: 114, noise: 0.81, cutoff: 3400, modes: [[447, 0.44, 156], [1262, 0.29, 187], [1741, 0.18, 204]] },
  turf: { ms: 64, decay: 168, noise: 0.31, cutoff: 920, modes: [[166, 0.65, 103], [326, 0.18, 170]] },
  net: { ms: 109, decay: 60, noise: 0.85, cutoff: 770, modes: [[114, 0.35, 84], [281, 0.14, 108]] },
  step: { ms: 96, decay: 66, noise: 0.67, cutoff: 1220, modes: [[92, 0.35, 89], [197, 0.27, 116]] },
};

export function buildCourtImpulses(indoor = false): ReadonlyMap<CourtImpactKind, Float32Array<ArrayBuffer>> {
  return new Map(Object.entries(PROFILES).map(([kind, profile]) => {
    const dry = buildImpulse(profile);
    return [kind as CourtImpactKind, indoor && (kind === 'glass' || kind.endsWith('racket'))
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
