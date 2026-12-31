import { careerWorldPage } from '../careerWorld/flag';
import type { PrimaryAxisId } from '../../core/types';
import { nextMasteryRarity, roundedArchiveAxes, archiveBonus, archiveModel, type ArchiveProgress, type ArchiveLoadout, type ArchiveSlot } from '../bplus/archive';
import { EQUIPMENT_MASTERY_THRESHOLDS, masteryLoadoutBonus } from '../bplus/equipmentMastery';
import { kitItems, displayKitPoints } from '../bplus/kitPoints';
import { integerPoolEndurancePoints } from '../bplus/integerRarityPoolV5';
import { alphaOutfitBonus } from '../bplus/alphaOutfits';
import { DELTA_AXES, type DeltaState } from '../w19/deltaEngine';

type ModelId = Parameters<typeof archiveModel>[0];

export const SLOT: Record<'en' | 'ru', Record<ArchiveSlot, string>> = {
  en: { racket: 'Racket', jersey: 'Jersey', overgrip: 'Grip', wristband: 'Wristband', shorts: 'Shorts', shoes: 'Shoes' },
  ru: { racket: 'Ракетка', jersey: 'Футболка', overgrip: 'Обмотка', wristband: 'Напульсник', shorts: 'Шорты', shoes: 'Обувь' },
};

export const AXIS_SHORT: Record<'en' | 'ru', Record<PrimaryAxisId, string>> = {
  en: { power: 'PWR', agility: 'AGI', control: 'CTL' },
  ru: { power: 'СИЛ', agility: 'ЛОВ', control: 'КОН' },
};

/** Archive bonuses include thousandths. Keep small swaps visible without trailing zeroes. */
/** Career World reads two decimals everywhere; the other profiles keep their three. */
const digits = () => careerWorldPage() ? 2 : 3;
export const gearValue = (value: number) => Number(value.toFixed(digits()));

export type GearVerdict = 'equipped' | 'starter' | 'upgrade' | 'mixed' | 'equal' | 'weaker';
export type GearComparison = { verdict: GearVerdict; deltas: Record<PrimaryAxisId, number>; enduranceDelta?:number; current?: ModelId };

/** Ordinary Live eligible equipment contribution, not full athlete attributes.
 * Uses gear points of the frozen Live kit. v6 displays raw integer points through the half-unit UI bridge.
 * Quick and protected matches keep their original base equipment contribution. */
export function ordinaryKitBonus(archive: ArchiveProgress | undefined, kit: ArchiveLoadout, projectedCopies?: ReadonlyMap<ModelId,number>) {
  if ((archive?.rarityPoolV1===4||(archive?.rarityPoolV1===5||(archive?.rarityPoolV1===6||archive?.rarityPoolV1===7))) || archive?.rarityOverlapV1 === 1 && careerWorldPage()) return displayKitPoints(kitItems(archive, kit, projectedCopies)); // v6 displayKitPoints keeps raw points distinct from the smooth court conversion.
  const base = archive?.racketRolesV1===1 ? roundedArchiveAxes({power:0,agility:0,control:0},kit) : archiveBonus(kit);
  if (archive?.equipmentMastery !== 1) return base;
  const merge = masteryLoadoutBonus(archive, kit, id => archiveModel(id).bonus, projectedCopies);
  const style = archive.outfitStyles === 1
    ? alphaOutfitBonus({owned: archive.owned, equipped:kit}) : {agility:0,control:0};
  return {
    power:(Math.round(base.power*100)+merge.power)/100,
    agility:(Math.round(base.agility*100)+merge.agility+Math.round(style.agility*100))/100,
    control:(Math.round(base.control*100)+merge.control+Math.round(style.control*100))/100,
  };
}

/**
 * A catalogue reference for a single owned item; not a simulated unlock, fitted kit or outfit.
 * Compare three rounded axes of the same tier, slot and (for a racket) shape, with the
 * adjacent model at level I. Derive the first reachable match, including actual copy distance.
 */
export function adjacentRarityReference(p: ArchiveProgress | undefined, id: ModelId, copies: number) {
  if (p?.rarityOverlapV1!==1 || p.equipmentMastery!==1 || !p.owned.includes(id)) return;
  const neighbor=nextMasteryRarity(id);
  if(!neighbor) return;
  const {slot}=archiveModel(id);
  const reference=ordinaryKitBonus(p,{[slot]:neighbor},new Map());
  for(const [i,threshold] of EQUIPMENT_MASTERY_THRESHOLDS.entries()) {
    const candidate=ordinaryKitBonus(p,{[slot]:id},new Map([[id,threshold]]));
    if(DELTA_AXES.every(axis=>candidate[axis]===reference[axis]))
      return {neighbor,level:i+1,required:threshold,remaining:Math.max(0,threshold-copies)};
  }
}

/**
 * Read-only replacement comparison against the item equipped in the same slot.
 * Uses the same per-axis archive bonuses that archiveBonus sums; never a combined rating.
 */
export function compareToEquipped(equipped: ArchiveLoadout, id: ModelId, archive?: ArchiveProgress): GearComparison {
  const model = archiveModel(id);
  const current = equipped[model.slot];
  const before = archive?.equipmentMastery === 1 ? ordinaryKitBonus(archive,equipped) : undefined;
  const after = before ? ordinaryKitBonus(archive,{...equipped,[model.slot]:id}) : undefined;
  const deltas = Object.fromEntries(DELTA_AXES.map(a =>
    [a, current === id ? 0 : gearValue(before && after ? after[a]-before[a] : model.bonus[a] - (current ? archiveModel(current).bonus[a] : 0))])) as Record<PrimaryAxisId, number>;
  const enduranceDelta=(archive?.rarityPoolV1===5||(archive?.rarityPoolV1===6||archive?.rarityPoolV1===7))?integerPoolEndurancePoints(kitItems(archive,{...equipped,[model.slot]:id}))-integerPoolEndurancePoints(kitItems(archive,equipped)):undefined;
  const endurance=enduranceDelta===undefined?{}:{enduranceDelta};
  if (current === id) return { verdict: 'equipped', deltas, current,...endurance };
  if (!current) return { verdict: 'starter', deltas,...endurance };
  const values = [...DELTA_AXES.map(a => deltas[a]),...(enduranceDelta===undefined?[]:[enduranceDelta])];
  const gains = values.some(v => v > 0);
  const losses = values.some(v => v < 0);
  return { verdict: gains && losses ? 'mixed' : gains ? 'upgrade' : losses ? 'weaker' : 'equal', deltas, current,...endurance };
}

/**
 * The parent owns the live match entitlement. Its focus identifies the model
 * that opened the handoff; the slot the player is browsing is only a view.
 * Neither comparison nor navigation writes the worn loadout.
 */
export function gearReviewSlotContext(state: Pick<DeltaState,'archive'|'draft'|'tour'>, model: ModelId,
  authorizedFocus: ArchiveSlot | undefined, viewedSlot: ArchiveSlot) {
  const reviewed = archiveModel(model).slot;
  if (reviewed !== authorizedFocus || !state.archive?.owned.includes(model) || state.draft || state.tour?.active) return;
  const { equipped } = state.archive;
  return { viewingReview: reviewed === viewedSlot, worn: equipped[viewedSlot], applied: equipped[reviewed] === model };
}

/** A resolved request is not an equip unless the committed slot contains that exact model. */
export function committedComparedKit(id: ModelId, committed?: ArchiveLoadout): boolean {
  return committed?.[archiveModel(id).slot] === id;
}

/** True when equipping is a real sporting gain or trade-off the player may want right now. */
export const worthEquipping = (verdict: GearVerdict) => verdict === 'starter' || verdict === 'upgrade' || verdict === 'mixed';

/** Signed text for one axis, e.g. +0.12 / −0.05 / 0. */
export const signedGear = (value: number) => (value > 0 ? `+${value}` : value < 0 ? `−${Math.abs(value)}` : '0');

/** "+0.12 PWR · 0 AGI · −0.05 CTL" — every axis, so a trade-off is never hidden. */
export const gearDeltaText = (c: GearComparison, ru: boolean, signed = signedGear) =>
  [...DELTA_AXES.map(a => `${signed(c.deltas[a])} ${AXIS_SHORT[ru ? 'ru' : 'en'][a]}`),...(c.enduranceDelta===undefined?[]:[`${signedGear(c.enduranceDelta)} END`])].join(' · ');

type T = (en: string, ru: string) => string;
/** Receipt wording by default; `compare` drops "Added to collection" for a model you are only inspecting. */
export function gearVerdictText(c: GearComparison, t: T, compare = false) {
  switch (c.verdict) {
    case 'equipped': return t('Equipped', 'Надето');
    case 'starter': return t('First for this slot · vs starter', 'Первый для слота · к стартовому');
    case 'upgrade': return t('Upgrade vs equipped', 'Лучше надетого');
    case 'mixed': return t('Trade-off vs equipped', 'Компромисс с надетым');
    case 'equal': return compare ? t('Same stats as equipped', 'Как надетый') : t('Added to collection · same stats as equipped', 'В коллекцию · как надетый');
    case 'weaker': return compare ? t('Weaker than equipped', 'Слабее надетого') : t('Added to collection · weaker than equipped', 'В коллекцию · слабее надетого');
  }
}

/** Short verdict for an owned item in the Gear list (it is already in the collection). */
export function gearVerdictShort(c: GearComparison, t: T) {
  switch (c.verdict) {
    case 'equipped': return t('Equipped', 'Надето');
    case 'starter': return t('vs starter', 'к стартовому');
    case 'upgrade': return t('better', 'лучше');
    case 'mixed': return t('trade-off', 'компромисс');
    case 'equal': return t('same stats', 'то же');
    case 'weaker': return t('weaker', 'слабее');
  }
}
