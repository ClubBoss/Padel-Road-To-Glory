/**
 * Developer TEST only (docs/skill-web). The court kernel asks these questions when a build carries them.
 * They are functions, so no saved setup, record or replay can hold them: only code that builds a point by hand.
 */
import type { AthleteActionKind } from '../integratedMatch/contract';
import type { TechniqueIdV1 } from '../athleteMastery9/techniqueRegistryV1';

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
  contact(c: SkillTestContact): SkillTestMods;
  /** Added to the stretch a learned Net Rush still accepts. */
  rushWindow: number;
  /** Multiplies the energy running costs. */
  movementDrain(stamina: number): number;
}>;
