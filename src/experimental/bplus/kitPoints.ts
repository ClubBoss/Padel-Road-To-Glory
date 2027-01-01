import { stableSmoothKitUnits } from './smoothKitCompatibility';
import { rawKitPointsBalance, rawKitPointsV7 } from './integerRarityPoolV7';
import { rawKitPointsV6 } from './integerRarityPoolV6';
import { integerPoolKernelPointsV5 } from './integerRarityPoolV5';
import { integerPoolKernelPoints } from './integerRarityPool';
import { rarityPoolPoints } from './rarityPool';
import type { PrimaryAxes } from '../../core/types';
import { alphaOutfitBonus } from './alphaOutfits';
import { archiveModel, archiveScale, ARCHIVE_GRADES, ARCHIVE_SLOTS, type ArchiveLoadout, type ArchiveProgress, type ArchiveSlot, type ArchiveTier, type ModelId } from './archive';
import { claimedMasteryCopies } from './manualMerge';
import { masteryLevel } from './equipmentMastery';

/** Career World TEST: what worn items are worth, in points, under kit law 1 (livePractice/kitLaw.ts). One source for the court and every screen. */
export type KitItem = Readonly<{ id: ModelId; level: 1 | 2 | 3 | 4 | 5; integerV4?:1;integerV5?:1;integerV6?:1;integerV7?:1;balanceV1?:1 }>;
const AXES = ['power', 'agility', 'control'] as const;
/** The three small slots gave a quarter of a racket or less; this makes each of the six worth looking for. */
export const SLOT_WORTH: Readonly<Record<ArchiveSlot, number>> = { racket: 1, shoes: 1, overgrip: 1, jersey: 1.7, shorts: 1.8, wristband: 1.8 };
/** Size of an item by series and rarity. A rarer item is a clear step, and an old epic still beats a new common one. */
export const KIT_SCALE: Readonly<Record<ArchiveTier, readonly number[]>> = { 1: [1, 1.5, 2.1], 2: [1.5, 2.1, 2.8], 3: [2, 2.7, 3.4, 4.2], 4: [2.5, 3.2, 4, 5] };
/** Share of the way to the next rarity by item level, and what levels add to an item that has none. */
const TO_NEXT = [0, .4, .7, .9, 1] as const, TOP_RATE = [0, .08, .14, .18, .2] as const;

/** Points of one item at its level. Level V equals the next rarity at level I. */
export function itemPoints({ id, level,integerV4,integerV5 }: KitItem): PrimaryAxes {
  const pool=integerV5===1?integerPoolKernelPointsV5(id,level):integerV4===1?integerPoolKernelPoints(id,level):rarityPoolPoints(id,level);if(pool)return pool;
  const { bonus, slot, tier, grade } = archiveModel(id), scales = KIT_SCALE[tier], at = ARCHIVE_GRADES.indexOf(grade), own = scales[at]!, next = scales[at + 1];
  const size = SLOT_WORTH[slot] * (next === undefined ? own * (1 + TOP_RATE[level - 1]!) : own + (next - own) * TO_NEXT[level - 1]!) / archiveScale(id);
  return { power: bonus.power * size, agility: bonus.agility * size, control: bonus.control * size };
}
/** Points of a whole kit, its outfit included, as every Career World screen shows them. */
export function kitPoints(kit: readonly KitItem[]): PrimaryAxes {
  if(kit.some(item=>item.integerV6===1||item.integerV7===1)){const raw=(kit.some(item=>item.balanceV1===1)?rawKitPointsBalance:kit.some(item=>item.integerV7===1)?rawKitPointsV7:rawKitPointsV6)(kit);return {power:stableSmoothKitUnits(raw.power),agility:stableSmoothKitUnits(raw.agility),control:stableSmoothKitUnits(raw.control)};}
  const equipped = Object.fromEntries(kit.map(x => [archiveModel(x.id).slot, x.id])) as ArchiveLoadout;
  const style = alphaOutfitBonus({ owned: kit.map(x => x.id), equipped }), sum = { power: 0, agility: style.agility, control: style.control };
  for (const item of kit) { const p = itemPoints(item); for (const a of AXES) sum[a] += p[a]; }
  return { power: Math.round(sum.power * 100) / 100, agility: Math.round(sum.agility * 100) / 100, control: Math.round(sum.control * 100) / 100 };
}

/** UI display bridge: keep the v4/v5 half-unit interface so existing formatters show true raw integer points, never a rounded physical number. */
export function displayKitPoints(kit:readonly KitItem[]):PrimaryAxes{
  if(kit.some(item=>item.integerV6===1||item.integerV7===1)){const p=(kit.some(item=>item.balanceV1===1)?rawKitPointsBalance:kit.some(item=>item.integerV7===1)?rawKitPointsV7:rawKitPointsV6)(kit);return {power:p.power/2,agility:p.agility/2,control:p.control/2};}
  return kitPoints(kit);
}

/** The worn items with their levels, in slot order. */
export function kitItems(archive: ArchiveProgress, kit: ArchiveLoadout | undefined = archive.equipped, copies: ReadonlyMap<ModelId, number> = claimedMasteryCopies(archive)): KitItem[] {
  return ARCHIVE_SLOTS.flatMap(slot => { const id = kit?.[slot]; return id ? [{ id, level: masteryLevel(copies.get(id) ?? 0),...(archive.equipmentBalanceV1===1?{balanceV1:1 as const}:{}),...(archive.rarityPoolV1===7?{integerV7:1 as const}:archive.rarityPoolV1===6?{integerV6:1 as const}:archive.rarityPoolV1===5?{integerV5:1 as const}:archive.rarityPoolV1===4?{integerV4:1 as const}:{}) }] : []; });
}
