import { createContext, useContext } from 'react';
import { permanentRank, type RpgState } from '../../lib/legacies/progression';
import { techniqueAxes, techniqueTierV1, type TechniqueIdV1 } from '../athleteMastery9/techniqueRegistryV1';
import { bodyTier, TIER_NEEDS, type LivingAxis } from './rules';

/** The four attributes of a Living Home career and the way to its training; nothing in every other one, so their screens stay as they are. */
export type Body = Readonly<{ level: (axis: LivingAxis) => number; train?: (axis: LivingAxis) => void }>;
export const BodyLevels = createContext<Body | undefined>(undefined);
export const AXIS_WORD: Readonly<Record<LivingAxis, string>> = { power: 'Power', agility: 'Agility', control: 'Control', endurance: 'Endurance' };

export type HeldTier = Readonly<{ tier: 2 | 3; needs: readonly Readonly<{ axis: LivingAxis; have: number; need: number }>[] }>;
/** The level a technique really has, and what the body still lacks when the points spent on it already allow more. */
export function techniqueStand(rpg: RpgState, id: TechniqueIdV1, body: Body | undefined): { tier: 1 | 2 | 3 | undefined; held?: HeldTier } {
  const earned = techniqueTierV1(id, axis => permanentRank(rpg, axis));
  if (!earned || !body) return { tier: earned };
  const axes = techniqueAxes(id), tier = bodyTier(earned, axes, body.level);
  if (tier >= earned) return { tier };
  const next = (tier + 1) as 2 | 3, need = TIER_NEEDS[next - 2]!;
  return { tier, held: { tier: next, needs: axes.map(axis => ({ axis, have: body.level(axis), need })).filter(n => n.have < n.need) } };
}
export const useBodyLevels = () => useContext(BodyLevels);
