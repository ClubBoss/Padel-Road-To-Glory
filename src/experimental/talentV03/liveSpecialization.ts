import {
  angleAccess, availableSp, MASTERY_TIER_RANKS, netRushAccess, permanentRank, techniqueAxis, techniqueTier,
  toggleAngle, toggleNetRush, type RpgState, type TechniqueId,
} from '../../lib/legacies/progression';

const fluencyRank = MASTERY_TIER_RANKS[1];
type SpecializationStatus = 'rank-required' | 'learning-required' | 'fluency-required' | 'point-required' | 'ready' | 'equipped';

export function liveSpecializationOption(rpg: RpgState, technique: TechniqueId, fluency: boolean) {
  const isAngle = technique === 'angle';
  const rank = permanentRank(rpg, techniqueAxis[technique]);
  const ownActive = isAngle ? rpg.activeAngle : rpg.activeNetRush === true;
  const otherActive = isAngle ? rpg.activeNetRush === true : rpg.activeAngle;
  const learned = isAngle ? rpg.learnedAngle && angleAccess(rpg) : rpg.learnedNetRush === true && netRushAccess(rpg);
  const status: SpecializationStatus = rank < fluencyRank ? 'rank-required'
    : !learned ? 'learning-required' : !fluency ? 'fluency-required'
    : ownActive && !otherActive ? 'equipped'
    : !ownActive && availableSp(rpg) + Number(otherActive) < 1 ? 'point-required' : 'ready';
  return {status, rank, requiredRank:fluencyRank, tier:techniqueTier(rpg, technique), releasesOther:otherActive};
}

/** Existing equip transitions, committed as one career save by the caller. No rank,
 * earned receipt, or permanent knowledge changes; failure never leaves a partial loadout. */
export function applyLiveSpecialization(rpg: RpgState, technique: TechniqueId, fluency: boolean): RpgState {
  if ((technique !== 'angle' && technique !== 'rush') ||
    liveSpecializationOption(rpg, technique, fluency).status !== 'ready') return rpg;
  if (technique === 'angle') {
    const released = rpg.activeNetRush ? toggleNetRush(rpg) : rpg;
    const next = released.activeAngle ? released : toggleAngle(released);
    return next.activeAngle && !next.activeNetRush ? next : rpg;
  }
  const released = rpg.activeAngle ? toggleAngle(rpg) : rpg;
  const next = released.activeNetRush ? released : toggleNetRush(released);
  return next.activeNetRush && !next.activeAngle ? next : rpg;
}
