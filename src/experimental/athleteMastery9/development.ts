import {
  developmentBudget, developmentRanksUsed, developmentSessionsClaimed, developmentSessionsEarned, effortRank,
  ELEMENT_TRAINING_AXES, ELEMENT_TRAINING_EFFORT_CAP, permanentRank, techniqueLearnedV1,
  type ElementTrainingAxis, type RpgState,
} from '../../lib/legacies/progression';
import { EARTH_EFFORT } from '../liveSettlement/candidateCareer';
import { TECHNIQUE_ADMITTED_IDS_V1, TECHNIQUE_REQUIREMENTS_V1, techniqueTierV1, type TechniqueIdV1, type TechniqueRankAxisV1 } from './techniqueRegistryV1';

const THRESHOLDS = [30, ELEMENT_TRAINING_EFFORT_CAP] as const;
const isTrainable = (axis: TechniqueRankAxisV1): axis is ElementTrainingAxis => (ELEMENT_TRAINING_AXES as readonly string[]).includes(axis);

/** Sessions of the existing free element drill needed to add `ranks` training ranks on one element. */
export function sessionsFor(rpg: RpgState, axis: ElementTrainingAxis, ranks: number): number {
  if (ranks <= 0) return 0;
  const target = THRESHOLDS[effortRank(rpg, axis) + ranks - 1];
  return target === undefined ? Infinity : Math.ceil(Math.max(0, target - rpg.effort[axis]) / EARTH_EFFORT);
}

export type DevelopmentStatus = Readonly<{
  crowned: boolean; budget: number; used: number; earned: number; claimed: number; open: number;
}>;
export function developmentStatus(rpg: RpgState, crowned: boolean): DevelopmentStatus {
  const earned = developmentSessionsEarned(rpg), claimed = developmentSessionsClaimed(rpg);
  return { crowned, budget: developmentBudget(crowned), used: developmentRanksUsed(rpg), earned, claimed, open: Math.max(0, earned - claimed) };
}

export type AdvancedGoal = Readonly<{
  id: TechniqueIdV1; from: 1 | 2; to: 2 | 3;
  needs: readonly Readonly<{ axis: TechniqueRankAxisV1; need: number; have: number }>[];
  ranks: number; sessions: number; afterCrown: boolean;
}>;

/**
 * The next mastery tier of a learned technique that bounded training can still reach: every missing rank is on a
 * trainable element, within its two training ranks and within the shared budget (now, or once the Crown raises it).
 * The highest reachable tier comes first (3/3 is the advanced goal); ties prefer fewer training ranks, then the id.
 */
export function advancedGoal(rpg: RpgState, crowned: boolean): AdvancedGoal | undefined {
  const used = developmentRanksUsed(rpg);
  let best: AdvancedGoal | undefined;
  for (const id of TECHNIQUE_ADMITTED_IDS_V1) {
    if (!techniqueLearnedV1(rpg, id)) continue;
    const tier = techniqueTierV1(id, axis => permanentRank(rpg, axis));
    if (tier === undefined || tier === 3) continue;
    const req = Object.entries(TECHNIQUE_REQUIREMENTS_V1[id]) as [TechniqueRankAxisV1, number][];
    for (const to of tier === 1 ? [3, 2] as const : [3] as const) {
      const need = to === 3 ? (req.length > 1 ? 4 : 5) : 3;
      const needs = req.map(([axis]) => ({ axis, need, have: permanentRank(rpg, axis) }));
      const missing = needs.filter(n => n.have < n.need);
      if (missing.some(n => !isTrainable(n.axis) || n.need - n.have > 2 - effortRank(rpg, n.axis as ElementTrainingAxis))) continue;
      const ranks = missing.reduce((n, m) => n + m.need - m.have, 0);
      if (used + ranks > developmentBudget(true)) continue;
      const afterCrown = used + ranks > developmentBudget(crowned);
      const sessions = missing.reduce((n, m) => n + sessionsFor(rpg, m.axis as ElementTrainingAxis, m.need - m.have), 0);
      const goal: AdvancedGoal = { id, from: tier, to, needs, ranks, sessions, afterCrown };
      if (!best || to > best.to || (to === best.to && (ranks < best.ranks || (ranks === best.ranks && id < best.id)))) best = goal;
      break;
    }
  }
  return best;
}
