import type { CourtImpact } from '../../adapters/audio/courtImpacts';
import type { PracticeEvent } from '../livePractice/simulation';

/**
 * How heavy a recorded contact feels, for the eye and the ear alike (Career World). It reads the speed the point has already
 * recorded; nothing in the point reads it. Measured over 200 points: a lob leaves at 12 m/s, a drive at 18, a smash at 32.
 */
export type Weight = 'soft' | 'plain' | 'strong' | 'smash';
export const STRONG = 24, SMASH = 27;
export function weightOf(speed: number, action = ''): Weight {
  if (speed > SMASH && (action === 'smash' || action === 'bandeja')) return 'smash';
  return speed > STRONG ? 'strong' : speed < 14 ? 'soft' : 'plain';
}
/** 0 for a touch, 1 for the fastest smash. */
export const force = (speed: number): number => Math.max(0, Math.min(1, (speed - 8) / 24));

/** The trail behind the ball, as a share of the usual one. */
export const TRAIL: Readonly<Record<Weight, number>> = { soft: .75, plain: 1.1, strong: 1.55, smash: 2 };

/** Speed the ball still has from the last stroke: every floor or glass on the way takes a part of it. */
export function carried(events: readonly PracticeEvent[], index: number): number {
  let kept = 1;
  for (let i = index - 1; i >= 0; i--) {
    const e = events[i]!;
    if (e.kind === 'stroke') return e.speed * kept;
    if (e.kind === 'surface') kept *= .72;
  }
  return 0;
}

/** Glass, wire, floor and net answer the ball that hit them, and a smash has a sound of its own. */
export function weighImpact(impact: CourtImpact | undefined, events: readonly PracticeEvent[], index: number): CourtImpact | undefined {
  const e = events[index];
  if (!impact || !e) return impact;
  if (e.kind === 'stroke') return { ...impact, dynamic: true, ...(e.incoming > 0 && weightOf(e.speed, e.action) === 'smash' ? { kind: 'smash' as const } : {}) };
  return e.kind === 'surface' ? { ...impact, dynamic: true, strength: .15 + .85 * force(carried(events, index)) } : impact;
}

/** The hall holds its breath louder as a rally goes on: 1 to 3, at the stroke where it rises; 0 at every other. */
export const RALLY_STEPS = [12, 18, 24] as const;
export const rallyRise = (hits: number): number => RALLY_STEPS.indexOf(hits as 12) + 1;
