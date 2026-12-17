import type { AthleteActionKind } from './contract';

// A normalized drawn wrist arc around the authored grip. Zero at contact and
// at the final pose; only the preparation and follow-through are shaped here.
export function strokeExpression(action: AthleteActionKind, progress: number, contact: number): number {
  const profile = (() => {
    switch (action) {
      case 'volley_fh':
      case 'volley_bh': return { load: 0.35, finish: 0.64, peak: 0.24 };
      case 'lob': return { load: 0.62, finish: 0.81, peak: 0.63 };
      case 'smash': return { load: 1, finish: 1, peak: 0.31 };
      case 'bandeja': return { load: 0.83, finish: 0.78, peak: 0.54 };
      case 'glass_recover_fh':
      case 'glass_recover_bh': return { load: 0.50, finish: 0.60, peak: 0.42 };
      default: return { load: 0.78, finish: 0.90, peak: 0.46 };
    }
  })();
  if (progress === contact || progress === 1) return 0;
  if (progress < contact) return -Math.cos((progress / contact) * Math.PI * 0.5) * profile.load;
  const recovery = (progress - contact) / (1 - contact);
  const phase = recovery <= profile.peak
    ? (recovery / profile.peak) * Math.PI * 0.5
    : (0.5 + (recovery - profile.peak) / (1 - profile.peak) * 0.5) * Math.PI;
  return Math.sin(phase) * profile.finish;
}

/** Advance the authored post-contact poses at the cadence of the stroke. */
export function strokeRecovery(action: AthleteActionKind, elapsed: number): number {
  switch (action) {
    case 'volley_fh':
    case 'volley_bh': return 1 - (1 - elapsed) ** 2.4;
    case 'lob': return elapsed ** 1.22;
    case 'smash': return 1 - (1 - elapsed) ** 1.85;
    case 'bandeja': return 1 - (1 - elapsed) ** 1.25;
    case 'glass_recover_fh':
    case 'glass_recover_bh': return elapsed ** 1.12;
    default: return elapsed <= 0.68
      ? 0.91 * (1 - (1 - elapsed / 0.68) ** 1.7)
      : 0.91 + 0.09 * (elapsed - 0.68) / 0.32;
  }
}
