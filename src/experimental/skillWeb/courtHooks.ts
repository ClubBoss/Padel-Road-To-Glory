/**
 * Skill web, developer TEST: what the `test` nodes do on court, and how a plan becomes the hero's court build.
 * Every size below is a TEST value. Effects of one kind never add up: the largest eligible one counts.
 */
import type { SkillTestContact, SkillTestHooks, SkillTestMods } from '../livePractice/skillTestHooks';
import type { Build as CourtBuild } from '../livePractice/simulation';
import { TECHNIQUE_PROFILE_V2, type TechniqueIdV1, type TechniqueTierV1 } from '../athleteMastery9/techniqueRegistryV1';
import { nodeOf, type Axis } from './manifest';
import type { Plan } from './progression';

const SPREAD = [.93, .87, .80] as const, SKILL = [1, 2, 3] as const, ARC = [.95, .90, .85] as const;
const RECOVERY = [3, 5, 7] as const, DRAIN = [.92, .86, .80] as const, TIRED_ARC = [.96, .92, .88] as const;
export const SAVED_ENERGY = .7, PRESSURE_BITE = 4, PRESSURE_SKILL = -1.5, TOUCH_SKILL = 2, RESET_ARC = 1.007, FIRST_STEP = .1;

const isDrive = (a: SkillTestContact['action']) => a === 'forehand' || a === 'backhand';
const isVolley = (a: SkillTestContact['action']) => a === 'volley_fh' || a === 'volley_bh';
const isOverhead = (a: SkillTestContact['action']) => a === 'smash' || a === 'bandeja';
/** Volleys and the bandeja: the touch shots of the front court. */
const isNet = (a: SkillTestContact['action']) => isVolley(a) || a === 'bandeja';

export function courtHooks(ranks: Plan['ranks']): SkillTestHooks {
  const at = <T>(id: string, values: readonly T[]): T | undefined => values[(ranks[id] ?? 0) - 1];
  const has = (id: string) => (ranks[id] ?? 0) > 0;
  const contact = (c: SkillTestContact): SkillTestMods => {
    let arc = 1, spread = 1, skill = 0, penalty = 0, energy = 1, holdEnergy = false, recoveryCut = 0, bite = 0;
    const steadier = (id: string, withSkill: boolean) => {
      spread = Math.min(spread, at(id, SPREAD) ?? 1);
      if (withSkill) skill = Math.max(skill, at(id, SKILL) ?? 0);
    };
    const plain = !c.technique && !c.loft && !c.offGlass;
    if (plain && c.action === 'smash' && c.stretch < .8 && c.preparation >= .5) steadier('fire_clean_transfer', true);
    if (plain && (isOverhead(c.action) || isDrive(c.action)) && c.stretch < .6) arc = Math.min(arc, at('fire_heavy_contact', ARC) ?? 1);
    // Tired bandejas and drives keep their pace for the same energy. Never added to Heavy Contact: the flatter of the two counts.
    // A smash is left out: the fatigue speed cap holds it, so a flatter arc would change nothing.
    const tired = plain && (c.action === 'bandeja' || isDrive(c.action)) && c.stamina < .7 ? at('hybrid_sustained_attack', TIRED_ARC) : undefined;
    if (tired !== undefined && tired < arc) { arc = tired; holdEnergy = true; }
    if (!c.loft && c.crosscourt) steadier('water_line_discipline', false);
    if (plain && isNet(c.action) && c.stretch < .8) steadier('water_calm_hands', true);
    if (!c.loft && c.stretch >= .65 && c.stamina < .75) steadier('earth_grounded_stance', true);
    if (!c.loft && isNet(c.action) && c.actorSpeed > 1.5) steadier('hybrid_moving_placement', false);
    if (isNet(c.action)) recoveryCut = at('air_quick_recovery', RECOVERY) ?? 0;
    if (c.technique === 'flat_drive') {
      if (has('fire_deep_pressure')) { bite = PRESSURE_BITE; penalty = PRESSURE_SKILL; }
      if (has('fire_efficient_drive')) energy = SAVED_ENERGY;
    }
    if (c.technique === 'net_rush' && has('air_light_feet')) energy = SAVED_ENERGY;
    if (c.technique === 'soft_angle') {
      if (has('water_fine_touch')) { skill = Math.max(skill, TOUCH_SKILL); spread = Math.min(spread, SPREAD[2]); }
      if (has('water_easy_touch')) energy = SAVED_ENERGY;
    }
    if (c.technique === 'reset_lob') {
      if (has('earth_deep_reset')) arc = RESET_ARC;
      if (has('earth_economy_lob')) energy = SAVED_ENERGY;
    }
    return { arc, spread, skill: skill + penalty, energy, holdEnergy, recoveryCut, bite };
  };
  return {
    contact,
    rushWindow: has('air_first_step') ? FIRST_STEP : 0,
    movementDrain: stamina => stamina < .7 ? at('earth_rally_reserve', DRAIN) ?? 1 : 1,
  };
}

/** The court laws a new career plays under, so the TEST hero has a miss chance and learned-technique moments like a real one. */
export const CAREER_LAWS = { shotSkill: 1, wide: 1, fine: 1, place: 1, step: 1, charge: 1 } as const;

/** Own attributes of the hero on the court's own scale, before foundation ranks. */
export type CourtAxes = Readonly<{ power: number; agility: number; control: number; endurance: number }>;

/** Technique loadout of the plan, in the kernel's canonical order. */
export function loadoutOf(plan: Plan) {
  const active = plan.active.flatMap(id => {
    const node = nodeOf(id);
    return node?.technique ? [{ id: node.technique as TechniqueIdV1, tier: plan.ranks[id] as TechniqueTierV1 }] : [];
  }).sort((a, b) => a.id < b.id ? -1 : 1);
  return { profile: TECHNIQUE_PROFILE_V2, active } as const;
}

/**
 * The hero's build for the TEST. Foundations are the existing skill rank (+1 on court each, Endurance as an energy rank).
 * Soft Angle keeps its old binding in the kernel, which is why `progression` names it too.
 */
export function heroBuild(plan: Plan, own: CourtAxes): CourtBuild {
  const rank = (axis: Axis) => own[axis] + (plan.ranks[`${axis === 'power' ? 'fire' : axis === 'agility' ? 'air' : axis === 'control' ? 'water' : 'earth'}_foundation`] ?? 0);
  const techniqueLoadoutV1 = loadoutOf(plan);
  const angle = techniqueLoadoutV1.active.find(t => t.id === 'soft_angle');
  const rush = techniqueLoadoutV1.active.find(t => t.id === 'net_rush');
  return {
    ...CAREER_LAWS, power: rank('power'), agility: rank('agility'), control: rank('control'),
    techniqueLoadoutV1,
    progression: {
      endurance: rank('endurance'), angle: Boolean(angle),
      ...(rush ? { tendency: 'net_attacker' as const } : {}),
      ...(angle && angle.tier > 1 || rush && rush.tier > 1
        ? { mastery: { ...(angle && angle.tier > 1 ? { angle: angle.tier as 2 | 3 } : {}), ...(rush && rush.tier > 1 ? { rush: rush.tier as 2 | 3 } : {}) } } : {}),
    },
    skillTest: courtHooks(plan.ranks),
  };
}
