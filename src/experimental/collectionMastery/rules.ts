import { claimedMasteryCopies } from '../bplus/manualMerge';
import {ordinaryKitBonus,gearValue} from '../waveX2/gearCompare';
import { archiveModel, type ArchiveProgress, type ArchiveTier, type ModelId } from '../bplus/archive';
import { masteryLevel, masteryItemRate, EQUIPMENT_MASTERY_THRESHOLDS } from '../bplus/equipmentMastery';

/** The exact ordinary draw odds of a Sport case (see ordinaryGrade in bplus/archive.ts). */
export function drawOdds(tier: ArchiveTier, ru = false): string {
  const [c, r, e, l] = ru ? ['обычная', 'редкая', 'эпическая', 'легендарная'] : ['common', 'rare', 'epic', 'Legendary'];
  return tier < 3 ? `80% ${c}, 19% ${r}, 1% ${e}` : `79% ${c}, 19% ${r}, 1% ${e}, 1% ${l}`;
}
/** The same odds as numbers. */
export const drawShare = (tier: ArchiveTier): readonly (readonly [grade: 'common' | 'rare' | 'epic' | 'legendary', percent: number])[] =>
  tier < 3 ? [['common', 80], ['rare', 19], ['epic', 1]] : [['common', 79], ['rare', 19], ['epic', 1], ['legendary', 1]];
const AXES = [['power', ['PWR', 'СИЛ']], ['agility', ['AGI', 'ЛОВ']], ['control', ['CTL', 'КОН']]] as const;
/** What the item's next level adds to its own bonuses, per attribute (attribute points). */
export function nextLevelGain(id: ModelId, copies: number, p?: ArchiveProgress, knownCounts?:ReadonlyMap<ModelId,number>): [readonly [string, string], number][] | undefined {
  const level = masteryLevel(copies);
  if (level >= 5) return;
  const next = (EQUIPMENT_MASTERY_THRESHOLDS as readonly number[])[level]!, b = archiveModel(id).bonus;
  if(p?.rarityOverlapV1===1){
    const counts=knownCounts??claimedMasteryCopies(p), worn={...p.equipped,[archiveModel(id).slot]:id};
    const before=ordinaryKitBonus(p,worn,new Map(counts).set(id,copies));
    const after=ordinaryKitBonus(p,worn,new Map(counts).set(id,next));
    return AXES.filter(([axis])=>after[axis]!==before[axis]).map(([axis,names])=>[names,gearValue(after[axis]-before[axis])]);
  }
  const d = (masteryItemRate(p,id,next) - masteryItemRate(p,id,copies)) / 100;
  return AXES.filter(([a]) => b[a] > 0).map(([a, names]) => [names, b[a] * d]);
}
