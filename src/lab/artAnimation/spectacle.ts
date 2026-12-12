import {mulberry32} from './easing';

/**
 * Selective spectacle: a small budgeted set of original procedural effects.
 * Complements (does not replace) `src/experimental/bplus/spectacle.ts`, whose `SpectacleKind`
 * is the input here. Rule: ordinary contacts get nothing; effects are rare enough to mean something.
 */
export type EffectKind = 'chalk_puff' | 'glass_dust' | 'smash_shock' | 'net_ripple' | 'sweat_flick' | 'match_sparks';
export type SpectacleInput = 'ordinary' | 'smash' | 'deep-lob' | 'recovery' | 'glass' | 'talent';

export interface BudgetState {
  /** effects spent in the current rally */ rallyCount: number;
  /** seconds since last effect */ sinceLast: number;
}
export interface SelectCtx {
  readonly kind: SpectacleInput;
  readonly decisive: boolean; // point-ending contact
  readonly matchPoint?: boolean;
  readonly reduced?: boolean;
  readonly budget: BudgetState;
}
export const RALLY_BUDGET = 2;
export const COOLDOWN_S = 1.2;

/** Returns the effect to play, or null. Deterministic & reduced-motion safe. */
export function selectEffect(c: SelectCtx): EffectKind | null {
  if (c.reduced) return null;
  if (c.budget.rallyCount >= RALLY_BUDGET && !c.decisive) return null;
  if (c.budget.sinceLast < COOLDOWN_S && !c.decisive) return null;
  if (c.matchPoint && c.decisive) return 'match_sparks';
  switch (c.kind) {
    case 'smash': return c.decisive || c.budget.rallyCount === 0 ? 'smash_shock' : null;
    case 'glass': return c.decisive ? 'glass_dust' : null;
    case 'recovery': return 'sweat_flick';
    case 'deep-lob': return c.decisive ? 'chalk_puff' : null;
    case 'talent': return c.decisive ? 'sweat_flick' : null;
    default: return c.decisive ? 'chalk_puff' : null;
  }
}

export interface Particle {
  x: number; y: number; vx: number; vy: number; life: number; age: number; size: number; kind: 'dot' | 'streak' | 'ring';
  color: string; gravity: number; drag: number;
}
export interface EmitterSpec { readonly count: number; readonly speed: [number, number]; readonly life: [number, number]; readonly size: [number, number]; readonly colors: string[]; readonly gravity: number; readonly drag: number; readonly kind: Particle['kind']; readonly arc: [number, number]; }

/** Original palette tied to the accepted C+ look (court blue, warm brick, cream line). */
export const EFFECTS: Record<EffectKind, EmitterSpec> = {
  chalk_puff: {count: 9, speed: [14, 46], life: [0.35, 0.6], size: [1.5, 3.2], colors: ['#F4F1E6', '#DCD8C8'], gravity: -8, drag: 3.2, kind: 'dot', arc: [-Math.PI, 0]},
  glass_dust: {count: 14, speed: [20, 70], life: [0.3, 0.7], size: [1, 2.4], colors: ['#CFF3FF', '#9CEBFF', '#FFFFFF'], gravity: 60, drag: 2.2, kind: 'dot', arc: [-Math.PI * 0.9, -Math.PI * 0.1]},
  smash_shock: {count: 10, speed: [60, 130], life: [0.22, 0.38], size: [8, 14], colors: ['#FFE5A3', '#FF873A'], gravity: 0, drag: 5, kind: 'streak', arc: [-Math.PI, 0]},
  net_ripple: {count: 4, speed: [0, 0], life: [0.45, 0.6], size: [10, 26], colors: ['#F4F1E6'], gravity: 0, drag: 0, kind: 'ring', arc: [0, 0]},
  sweat_flick: {count: 5, speed: [18, 40], life: [0.3, 0.5], size: [1.4, 2.2], colors: ['#CFF3FF'], gravity: 90, drag: 1.5, kind: 'dot', arc: [-Math.PI * 0.95, -Math.PI * 0.55]},
  match_sparks: {count: 22, speed: [40, 120], life: [0.6, 1.1], size: [1.2, 2.6], colors: ['#FFE5A3', '#FF873A', '#9CEBFF'], gravity: 80, drag: 1.4, kind: 'dot', arc: [-Math.PI, 0]},
};

export function emit(kind: EffectKind, x: number, y: number, seed: number): Particle[] {
  const s = EFFECTS[kind];
  const r = mulberry32(seed);
  const out: Particle[] = [];
  for (let i = 0; i < s.count; i++) {
    const a = s.arc[0] + (s.arc[1] - s.arc[0]) * r();
    const sp = s.speed[0] + (s.speed[1] - s.speed[0]) * r();
    const ring = s.kind === 'ring';
    out.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: s.life[0] + (s.life[1] - s.life[0]) * r(), age: ring ? -i * 0.09 : 0,
      size: s.size[0] + (s.size[1] - s.size[0]) * (ring ? i / s.count : r()),
      kind: s.kind, color: s.colors[Math.floor(r() * s.colors.length) % s.colors.length], gravity: s.gravity, drag: s.drag,
    });
  }
  return out;
}
/** Pure step; returns a new live list. */
export function stepParticles(ps: Particle[], dt: number): Particle[] {
  const out: Particle[] = [];
  for (const p of ps) {
    const age = p.age + dt;
    if (age >= p.life) continue;
    const k = Math.exp(-p.drag * dt);
    const vx = p.vx * k, vy = p.vy * k + p.gravity * dt;
    out.push({...p, age, x: p.x + vx * dt, y: p.y + vy * dt, vx, vy});
  }
  return out;
}
export const alphaOf = (p: Particle): number => (p.age < 0 ? 0 : Math.max(0, 1 - p.age / p.life));

/**
 * Effect-budget reconciliation (art-layer contract for PR79).
 * 1. `selectEffect` rally cap (2) and 1.2 s cooldown apply to NON-decisive contacts only.
 * 2. A decisive (point-ending) contact may ALWAYS play its one effect, but never more than one per point
 *    and never under reduced motion.
 * 3. "Signature" presentation (flash + vignette + camera emphasis) is rarer still: smash/match-point only,
 *    <= SIGNATURE_PER_MATCH per match, >= SIGNATURE_COOLDOWN_S apart (match point exempt from the cooldown, not the cap).
 */
export const SIGNATURE_PER_MATCH = 3;
export const SIGNATURE_COOLDOWN_S = 20;
export type PresentationTier = 'restrained' | 'selective' | 'signature';
export function presentationTier(c: {kind: SpectacleInput; decisive: boolean; matchPoint?: boolean; reduced?: boolean; signaturesUsed: number; sinceLastSignature: number}): PresentationTier {
  if (c.reduced) return 'restrained';
  const eligible = c.decisive && (c.kind === 'smash' || !!c.matchPoint);
  if (eligible && c.signaturesUsed < SIGNATURE_PER_MATCH && (c.matchPoint || c.sinceLastSignature >= SIGNATURE_COOLDOWN_S)) return 'signature';
  return c.decisive || c.kind !== 'ordinary' ? 'selective' : 'restrained';
}
