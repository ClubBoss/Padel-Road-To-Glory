import { archiveModel, type ArchiveTier, type ModelId } from '../bplus/archive';
import { masteryLevel, masteryRate, EQUIPMENT_MASTERY_THRESHOLDS } from '../bplus/equipmentMastery';

/** The exact ordinary draw odds of a Sport case (see ordinaryGrade in bplus/archive.ts). */
export function drawOdds(tier: ArchiveTier, ru = false): string {
  const [c, r, e, l] = ru ? ['обычная', 'редкая', 'эпическая', 'легендарная'] : ['common', 'rare', 'epic', 'Legendary'];
  return tier < 3 ? `80% ${c}, 19% ${r}, 1% ${e}` : `79% ${c}, 19% ${r}, 1% ${e}, 1% ${l}`;
}
const AXES = [['power', ['PWR', 'СИЛ']], ['agility', ['AGI', 'ЛОВ']], ['control', ['CTL', 'КОН']]] as const;
/** What the item's next level adds to its own bonuses, per attribute (attribute points). */
export function nextLevelGain(id: ModelId, copies: number): [readonly [string, string], number][] | undefined {
  const level = masteryLevel(copies);
  if (level >= 5) return;
  const next = (EQUIPMENT_MASTERY_THRESHOLDS as readonly number[])[level]!, b = archiveModel(id).bonus;
  const d = (masteryRate(next) - masteryRate(copies)) / 100;
  return AXES.filter(([a]) => b[a] > 0).map(([a, names]) => [names, b[a] * d]);
}
