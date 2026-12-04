/**
 * Contextual padel perks & tactical loadout rules.
 * Keeps perks situational, capacity-bounded, and clearly separated from permanent axes.
 */

import { PERKS_CATALOG } from '../../content/catalogs/gameCatalog';
import type { AthleteState, PerkDef } from '../types';
import { techniqueLearningTarget, techniquePracticeProgress } from './techniquePractice';

export function isPerkUnlocked(
  state: AthleteState,
  perkId: string,
): { unlocked: boolean; reason?: string } {
  const perk = PERKS_CATALOG[perkId];
  if (!perk) return { unlocked: false, reason: 'Unknown perk.' };

  if (state.perkMastery[perkId] && state.perkMastery[perkId]!.level >= 1) {
    return { unlocked: true };
  }

  if (perk.prerequisiteAxis) {
    const currentVal = state.axes[perk.prerequisiteAxis.axis];
    if (currentVal < perk.prerequisiteAxis.value) {
      return {
        unlocked: false,
        reason: `Requires ${perk.prerequisiteAxis.axis.toUpperCase()} ${perk.prerequisiteAxis.value} (currently ${currentVal}).`,
      };
    }
  }

  if (perk.prerequisiteSkill) {
    const skillLevel = state.skills[perk.prerequisiteSkill.skill]?.level ?? 1;
    if (skillLevel < perk.prerequisiteSkill.level) {
      return {
        unlocked: false,
        reason: `Requires ${perk.prerequisiteSkill.skill.replace('_', ' ')} Lv ${perk.prerequisiteSkill.level}.`,
      };
    }
  }

  if (perk.prerequisitePerk) {
    const { id, level } = perk.prerequisitePerk;
    const current = state.perkMastery[id]?.level ?? 0;
    if (current < level) return { unlocked: false, reason: 'Requires ' + PERKS_CATALOG[id]?.name + ' mastery Lv ' + level + ' (currently ' + current + ').' };
  }
  const target = techniqueLearningTarget(perkId);
  if (techniquePracticeProgress(state, perkId) < target) {
    return { unlocked: false, reason: 'Practice effort: ' + techniquePracticeProgress(state, perkId) + '/' + target + '. Choose a relevant training route.' };
  }
  return { unlocked: true };
}

/** Learn independently of the active loadout, using existing prerequisites. */
export function learnPerk(state: AthleteState, perkId: string): { state: AthleteState; error?: string } {
  const eligibility = isPerkUnlocked(state, perkId);
  if (!eligibility.unlocked) return { state, error: eligibility.reason ?? 'Technique not available.' };
  if ((state.perkMastery[perkId]?.level ?? 0) >= 1) return { state };
  return { state: { ...state, perkMastery: { ...state.perkMastery, [perkId]: { level: 1, xp: 0 } } } };
}

export function getLoadoutCapacityUsed(state: AthleteState): number {
  return state.loadout.equippedPerkIds.reduce(
    (sum, id) => sum + (PERKS_CATALOG[id]?.capacityCost ?? 0),
    0,
  );
}

export function equipPerk(
  state: AthleteState,
  perkId: string,
): { state: AthleteState; error?: string } {
  const perk = PERKS_CATALOG[perkId];
  if (!perk) return { state, error: 'Unknown perk.' };
  if (state.loadout.equippedPerkIds.includes(perkId)) {
    return { state };
  }
  const unlock = isPerkUnlocked(state, perkId);
  if (!unlock.unlocked) {
    return { state, error: unlock.reason };
  }
  const used = getLoadoutCapacityUsed(state);
  if (used + perk.capacityCost > state.loadout.maxCapacity) {
    return {
      state,
      error: `Exceeds perk capacity (${used}/${state.loadout.maxCapacity}). Unequip one first.`,
    };
  }
  return {
    state: {
      ...state,
      loadout: {
        ...state.loadout,
        equippedPerkIds: [...state.loadout.equippedPerkIds, perkId],
      },
      perkMastery: (state.perkMastery[perkId]?.level ?? 0) >= 1
        ? state.perkMastery
        : { ...state.perkMastery, [perkId]: { level: 1, xp: 0 } },
    },
  };
}

export function unequipPerk(
  state: AthleteState,
  perkId: string,
): { state: AthleteState; error?: string } {
  if (!state.loadout.equippedPerkIds.includes(perkId)) {
    return { state, error: 'Perk is not currently equipped.' };
  }
  return {
    state: {
      ...state,
      loadout: {
        ...state.loadout,
        equippedPerkIds: state.loadout.equippedPerkIds.filter((id) => id !== perkId),
      },
    },
  };
}

export function getAllPerksByArchetype(): Record<PerkDef['archetype'], PerkDef[]> {
  const grouped: Record<PerkDef['archetype'], PerkDef[]> = {
    power_attacker: [],
    mobile_defender: [],
    technical_controller: [],
  };
  for (const perk of Object.values(PERKS_CATALOG)) {
    grouped[perk.archetype].push(perk);
  }
  return grouped;
}

/** Roots are independent; only catalog prerequisites create a visible edge. */
export function getTechniqueBranches(archetype: PerkDef['archetype']): { root: PerkDef; children: PerkDef[] }[] {
  const nodes = getAllPerksByArchetype()[archetype];
  const ids = new Set(nodes.map(p => p.id));
  return nodes.filter(p => !p.prerequisitePerk || !ids.has(p.prerequisitePerk.id))
    .map(root => ({ root, children: nodes.filter(p => p.prerequisitePerk?.id === root.id) }));
}
