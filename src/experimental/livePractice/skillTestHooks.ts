/**
 * Developer TEST only (docs/skill-web). The court kernel asks these questions when a build carries them.
 * They are functions, so no saved setup, record or replay can hold them: only code that builds a point by hand.
 */
import type { AthleteActionKind } from '../integratedMatch/contract';
import { TECHNIQUE_PROFILE_V2, validTechniqueLoadoutV1, type TechniqueLoadoutV1, type TechniqueIdV1 } from '../athleteMastery9/techniqueRegistryV1';

export type SkillTestContact = Readonly<{
  action: AthleteActionKind; technique?: TechniqueIdV1; ballY: number; stretch: number; preparation: number;
  offGlass: boolean; loft: boolean; crosscourt: boolean; actorSpeed: number; stamina: number;
}>;
export type SkillTestMods = Readonly<{
  /** Multiplies the arc of the chosen flight: below 1 is flatter and faster. The target never changes. */
  arc: number;
  /** Multiplies the landing scatter. */
  spread: number;
  /** Skill units added against the miss chance of this shot (shotSkill.ts). */
  skill: number;
  /** Multiplies the energy this contact costs. */
  energy: number;
  /** The energy is charged for the unmodified arc: more pace for the same cost. */
  holdEnergy: boolean;
  /** Match ticks added to how late the rivals read a landed shot. */
  bite: number;
  /** Ticks taken off the recovery of this stroke. */
  recoveryCut: number;
}>;
export type SkillTestHooks = Readonly<{
  /** Ephemeral catalogue comparison: never a persisted loadout. */
  contextualTechniques?: () => TechniqueLoadoutV1['active'];
  contact(c: SkillTestContact): SkillTestMods;
  /** Added to the stretch a learned Net Rush still accepts. */
  rushWindow: number;
  /** Multiplies the energy running costs. */
  movementDrain(stamina: number): number;
}>;

/** A raw record must never contain even a partial serialized TEST hook. */
export function assertNoSkillTestReplay(builds?: Readonly<Record<string, object>>) {
  if (Object.values(builds ?? {}).some(b => b && Object.hasOwn(b, 'skillTest'))) throw new Error('Skill web TEST hooks have no standard replay');
}

/** Validate each candidate against the same canonical catalogue, without weakening its saved three-slot cap.
 * Legacy angle/rush bindings must be identical in both arms of this controlled comparison. */
export function readContextualTestTechniques(hooks?: SkillTestHooks, base?: TechniqueLoadoutV1): TechniqueLoadoutV1['active'] | undefined {
  if (!hooks || !Object.hasOwn(hooks, 'contextualTechniques')) return;
  if (typeof hooks.contextualTechniques !== 'function' || !validTechniqueLoadoutV1(base) || base.profile !== TECHNIQUE_PROFILE_V2) throw new Error('Invalid contextual TEST catalogue');
  const all = hooks.contextualTechniques();
  if (!Array.isArray(all) || all.length > 7 || all.some((e,i) => !validTechniqueLoadoutV1({profile:TECHNIQUE_PROFILE_V2,active:[e]}) || (i > 0 && all[i-1]!.id >= e.id)) ||
      base.active.some(e => !all.some(a => a.id === e.id && a.tier === e.tier)) ||
      all.some(e => (e.id === 'soft_angle' || e.id === 'net_rush') && !base.active.some(a => a.id === e.id && a.tier === e.tier))) throw new Error('Invalid contextual TEST catalogue');
  return Object.freeze(all.map(e => Object.freeze({...e})));
}
