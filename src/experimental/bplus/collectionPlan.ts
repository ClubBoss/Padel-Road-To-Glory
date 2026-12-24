import {
  ARCHIVE_GRADES, ARCHIVE_MODELS, archiveModelsFor, archiveFamilyId, archiveModel, racketRoleOf, ARCHIVE_SLOTS, ARCHIVE_TIERS, archivePrice, archiveTier, LEGENDARY_GUARANTEE, legendaryDryCases,
  type ArchiveProgress, type ArchiveSlot, type ArchiveTier, type ModelId,
} from './archive';
import type { DeltaState } from '../w19/deltaEngine';

/**
 * Collection planning for the RPG & Incremental 3.0 TEST: read-only facts about the case tiers the player may
 * already buy. Lower-tier Sport cases have always been lawful after a title; this only shows what each one can
 * still add. Nothing here draws, prices, grants or changes a rule.
 */
export type TierPlan = Readonly<{
  tier: ArchiveTier;
  price: number;
  owned: number;
  total: number;
  /** Lower bound on the chance, in whole percent, that a Sport case's first draw is a model you don't own. */
  newChance: number;
  /** True when that chance is above zero but below one percent (a single missing Epic, say): say so, never "0%". */
  newChanceUnderOne: boolean;
  /** Slots with no model of this tier yet (the Basic collection of this tier). */
  basicMissing: readonly ArchiveSlot[];
}>;

const GRADE_ODDS = (tier: ArchiveTier) => tier < 3
  ? { common: 80, rare: 19, epic: 1, legendary: 0 } : { common: 79, rare: 19, epic: 1, legendary: 1 };

/** Exact enumeration of the Sport case first draw (grade x slot) under the published odds and duplicate protection.
 * The Tier 1 wardrobe pacing can only raise the chance, so the result is a lower bound. */
export function newItemChance(p: ArchiveProgress, tier: ArchiveTier): number {
  return Math.floor(newItemChanceExact(p, tier));
}

function newItemChanceExact(p: ArchiveProgress, tier: ArchiveTier): number {
  const owned = new Set(p.owned);
  const families = new Set(p.owned.map(archiveFamilyId));
  const models = archiveModelsFor(p).filter(m => m.tier === tier);
  const missingSlot = ARCHIVE_SLOTS.some(slot => !p.owned.some(id => id.split(':')[1] === slot));
  const unownedOrdinary = ARCHIVE_MODELS.some(m => m.tier === tier && m.grade !== 'legendary' && !families.has(archiveFamilyId(m.id)));
  const unownedLegendary = ARCHIVE_MODELS.some(m => m.tier === tier && m.grade === 'legendary' && !families.has(archiveFamilyId(m.id)));
  const guaranteed = p.incremental3V1 === 1 && tier >= 3 && unownedLegendary && legendaryDryCases(p, tier) >= LEGENDARY_GUARANTEE - 1;
  const odds = GRADE_ODDS(tier);
  let chance = 0;
  for (const grade of ARCHIVE_GRADES) for (const slot of ARCHIVE_SLOTS) {
    const weight = odds[grade] / ARCHIVE_SLOTS.length;
    if (!weight) continue;
    const family = models.filter(m => m.slot === slot && m.grade === grade);
    const freshShare = family.filter(m => !owned.has(m.id)).length / family.length;
    if (grade !== 'legendary' && guaranteed) { chance += weight; continue; }
    if (grade !== 'legendary' && (missingSlot || ((p.dry[tier] ?? 0) >= 2 && unownedOrdinary))) chance += weight;
    else chance += weight * freshShare;
  }
  return chance;
}

/** A quote for the next ordinary single-item Sport case, not an upgrade-
 * target request, seeded prediction, or a probability of finding gear eventually.
 * Protection/replacement has priority. If those rules can alter the nominal
 * model chance, show its eligibility rather than claiming an exact percentage. */
export function desiredSportCaseChance(p: ArchiveProgress, id: ModelId) {
  const model=archiveModel(id);
  if (!model || p.mode!=='sport-stable' || p.equipmentMastery!==1) return;
  const {tier,grade}=model;
  const family=archiveFamilyId(id), models=archiveModelsFor(p).filter(m=>archiveFamilyId(m.id)===family);
  if (!models.length || (racketRoleOf(id)&&!models.some(m=>m.id===id))) return;
  const nominal=GRADE_ODDS(tier)[grade]/ARCHIVE_SLOTS.length;
  const percent=nominal/(racketRoleOf(id)?models.length:1);
  const owned=new Set(p.owned.map(archiveFamilyId));
  const missingLegendary=ARCHIVE_MODELS.some(m=>m.tier===tier&&m.grade==='legendary'&&!owned.has(archiveFamilyId(m.id)));
  const guaranteed=p.incremental3V1===1&&tier>=3&&missingLegendary&&legendaryDryCases(p,tier)>=LEGENDARY_GUARANTEE-1;
  if(grade==='legendary')return {kind:guaranteed?'lower-bound':'nominal',percent} as const;
  if(guaranteed)return {kind:'unavailable',reason:'legendary'} as const;
  // The first incomplete eligible Tier 1 wardrobe is chosen *before* the
  // ordinary slot/dry replacements, regardless of the natural ordinary grade.
  const wardrobe=p.outfitPacing===2&&tier===1
    ? (['common','rare','epic'] as const).filter(g=>(p.eligibleSets??0)>=(g==='epic'?125:g==='rare'?40:0))
      .map(g=>ARCHIVE_MODELS.filter(m=>m.tier===tier&&m.grade===g&&m.slot!=='racket'&&m.slot!=='overgrip'&&!owned.has(archiveFamilyId(m.id))))
      .find(items=>items.length>0) : undefined;
  if(wardrobe?.length)return wardrobe.some(m=>m.id===id)?{kind:'priority',reason:'wardrobe'} as const:
    {kind:'unavailable',reason:'wardrobe'} as const;
  const missingSlot=ARCHIVE_SLOTS.some(s=>!p.owned.some(i=>archiveModel(i).slot===s));
  const missingOrdinary=ARCHIVE_MODELS.some(m=>m.tier===tier&&m.grade!=='legendary'&&!owned.has(archiveFamilyId(m.id)));
  if(missingSlot||((p.dry[tier]??0)>=2&&missingOrdinary))return {kind:'protected'} as const;
  // Family grade × slot, and the published independent 50/50 shape subpool
  // if an exact racket is requested. This is a nominal chance, not RNG access.
  return {kind:'nominal',percent} as const;
}

export function collectionPlan(state: DeltaState): readonly TierPlan[] {
  const p = state.archive;
  if (!p) return [];
  const open = archiveTier(state.cleared);
  return ARCHIVE_TIERS.filter(tier => tier <= open).map(tier => {
    const models = archiveModelsFor(p).filter(m => m.tier === tier);
    return {
      tier, price: archivePrice(tier, { kind: 'sport' }),
      owned: models.filter(m => p.owned.includes(m.id)).length, total: models.length,
      newChance: newItemChance(p, tier),
      newChanceUnderOne: newItemChance(p, tier) === 0 && newItemChanceExact(p, tier) > 0,
      basicMissing: ARCHIVE_SLOTS.filter(slot => !p.owned.some(id => id.startsWith(`${tier}:${slot}:`))),
    };
  });
}

/** The open tier where a Sport case is most likely to add a model, per PP. Undefined once nothing is missing. */
export function bestCollectionTier(state: DeltaState): TierPlan | undefined {
  return collectionPlan(state).filter(plan => plan.owned < plan.total && plan.newChance > 0)
    .sort((a, b) => b.newChance / b.price - a.newChance / a.price || a.tier - b.tier)[0];
}

/** The next distinct collection accomplishment: the open tier whose Basic collection (one model per slot) is
 * closest to complete, then the six-piece exact-rarity series closest to complete. */
export function nextCollectionAccomplishment(state: DeltaState) {
  const p = state.archive;
  if (!p) return;
  const plans = collectionPlan(state);
  const basic = plans.filter(plan => plan.basicMissing.length > 0).sort((a, b) => a.basicMissing.length - b.basicMissing.length || a.tier - b.tier)[0];
  if (basic) return { kind: 'basic' as const, tier: basic.tier, have: 6 - basic.basicMissing.length, need: 6, missing: basic.basicMissing, plan: basic };
  const families = new Set(p.owned.map(archiveFamilyId));
  const series = plans.flatMap(plan => (['common', 'rare', 'epic'] as const).map(grade => {
    const models = ARCHIVE_MODELS.filter(m => m.tier === plan.tier && m.grade === grade);
    return { kind: 'series' as const, tier: plan.tier, grade, have: models.filter(m => families.has(archiveFamilyId(m.id))).length, need: models.length, plan };
  })).filter(s => s.have < s.need).sort((a, b) => (b.have - a.have) || a.tier - b.tier)[0];
  return series;
}
