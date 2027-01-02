import {freshSmoothEconomy,smoothAdvance,smoothCount,validSmoothEconomy,validSmoothReceipt,type SmoothEconomy,type SmoothReceipt} from '../economyPilot/comparableEconomy';
import { rarityTargetReceipt, validRarityTargetHistory, rarityTargetAtCase, type RarityTargetState, type RarityTargetReceipt } from './rarityTarget';
import { RARITY_POOL_PRICE, rarityPoolDraw, rarityPoolModel, rarityPoolModels, rarityPoolModelsFor, rarityPoolPaidBonus, rarityPoolScale, type RarityPoolId } from './rarityPool';
import { taskPPAmount,taskPPHomeAmount,validateTaskPP,type TaskPPLedger } from '../careerWorld/taskPPTest';
import { validManualMerge, type ManualMergeState } from './manualMerge';
import {withPrimeQuick} from '../longTerm/primeQuick';
import { appendPilotHistory, independentComparableLocalMilestone, freshEconomyPilotHistory, pilotEarnedPP, readEconomyPilotCredits, type EconomyPilotHistory } from '../economyPilot/rewards';
import { masteryChest, masteryChestCash, masteryCopies, masteryLevel, type ChestReceipt } from './equipmentMastery';
import { hasRacketChoiceV1, readRacketChoiceV1, type RacketChoiceV1 } from './racketChoiceV1';
import { Mulberry32Rng } from '../../adapters/rng/prng';
import {
  creditCash,
  debitCash,
  isExpandedLedger,
  LEGACY_LEDGER_CAP_CENTS,
  ledgerCapFor,
  ledgerCreditHeadroom,
  MAX_TECHNICAL_LEDGER_CENTS,
} from '../../core/economy/ledger';
import type { PrimaryAxes } from '../../core/types';
import { tierPurse, earningTier } from '../v10b/permanentRewards';
import type { EquipmentCase } from '../v10b/rewards';
import { ELITE_CASE_CAP } from '../v10d/career';
import type { DeltaState } from '../w19/deltaEngine';

export const ARCHIVE_TIERS = [1, 2, 3, 4] as const;
export const ARCHIVE_SLOTS = ['racket', 'shoes', 'jersey', 'shorts', 'overgrip', 'wristband'] as const;
export const ARCHIVE_GRADES = ['common', 'rare', 'epic', 'legendary'] as const;
export type ArchiveMode = 'sport' | 'focus' | 'sport-stable';
export type ArchiveTier = typeof ARCHIVE_TIERS[number];
export type ArchiveSlot = typeof ARCHIVE_SLOTS[number];
type ArchiveGrade = typeof ARCHIVE_GRADES[number];
export type ArchiveFamilyId = `${ArchiveTier}:${ArchiveSlot}:${ArchiveGrade}`;
export type RacketRole = 'drive'|'precision';
export type ModelId = RarityPoolId | ArchiveFamilyId | `${ArchiveTier}:racket:${ArchiveGrade}:${RacketRole}`;
export const archiveFamilyId = (id:ModelId):ArchiveFamilyId => (rarityPoolModel(id)?id:id.split(':').slice(0,3).join(':')) as ArchiveFamilyId;
export function racketRoleOf(id:string):RacketRole|undefined {
  if(typeof id!=='string')return;
  if(!MODELS.has(id as ModelId))return;
  const role=id.split(':')[3];
  return role==='drive'||role==='precision'?role:undefined;
}
export const archiveRacketRole=racketRoleOf;
export type ArchiveLoadout = Partial<Record<ArchiveSlot, ModelId>>;

const VECTORS: Record<ArchiveSlot, PrimaryAxes> = {
  racket: { power: .9, agility: .25, control: .85 },
  shoes: { power: 0, agility: 1, control: .25 },
  jersey: { power: 0, agility: .35, control: .15 },
  shorts: { power: 0, agility: .45, control: .05 },
  overgrip: { power: .2, agility: 0, control: .65 },
  wristband: { power: 0, agility: 0, control: .35 },
};
const FACTOR = { common: 1, rare: 1.3, epic: 1.6, legendary: 1.9 };
const DUPLICATE_PERCENT = { common: 10, rare: 15, epic: 20, legendary: 20 };

type ArchiveModel = { id: ModelId; tier: ArchiveTier; slot: ArchiveSlot; grade: ArchiveGrade; bonus: PrimaryAxes; rarity?: import('./rarityPool').PoolRarity; role?:string };
export const ARCHIVE_MODELS:ArchiveModel[] = ARCHIVE_TIERS.flatMap(tier => ARCHIVE_SLOTS.flatMap(slot =>
  ARCHIVE_GRADES.filter(grade => tier >= 3 || grade !== 'legendary').map(grade => {
    const id: ModelId = `${tier}:${slot}:${grade}`;
    const scale = FACTOR[grade] + .6 * (tier - 1);
    const v = VECTORS[slot];
    return { id, tier, slot, grade, bonus: { power: v.power * scale, agility: v.agility * scale, control: v.control * scale } };
  })));
// Exact model identity changes only in the isolated profile; base catalogue and family odds stay frozen.
const ROLE_MODELS:ArchiveModel[]=ARCHIVE_MODELS.flatMap(model=>model.slot!=='racket'?[model]:
  (['drive','precision'] as const).map(role=>{
    const shift=(role==='drive'?1:-1)*.30*(FACTOR[model.grade]+.6*(model.tier-1));
    return {...model,id:`${model.tier}:racket:${model.grade}:${role}` as ModelId,
      bonus:{...model.bonus,power:model.bonus.power+shift,control:model.bonus.control-shift}};
  }));
export const archiveModelsFor=(p?:ArchiveProgress)=>p?.rarityPoolV1?rarityPoolModelsFor(p):p?.racketRolesV1===1?ROLE_MODELS:ARCHIVE_MODELS;
const MODELS = new Map<ModelId,ArchiveModel>([...ARCHIVE_MODELS,...ROLE_MODELS,...rarityPoolModels].map(model => [model.id, model]));
export const archiveModel = (id: ModelId) => MODELS.get(id)!;
/** Same tier, slot and exact role; there is no Legendary in the first two tiers. */
export function nextMasteryRarity(id:ModelId):ModelId|undefined {
  const m=MODELS.get(id); if(!m||rarityPoolModel(id))return;
  const next=ARCHIVE_GRADES[ARCHIVE_GRADES.indexOf(m.grade)+1]; if(!next)return;
  const role=racketRoleOf(id);
  const target=(role?`${m.tier}:racket:${next}:${role}`:`${m.tier}:${m.slot}:${next}`) as ModelId;
  return MODELS.has(target)?target:undefined;
}
export const archiveScale=(id:ModelId)=>{const m=archiveModel(id);return rarityPoolScale(id)??(FACTOR[m.grade]+.6*(m.tier-1));};
export const archiveTarget = (tier: ArchiveTier, slot: ArchiveSlot): ModelId => `${tier}:${slot}:rare`;
export const archiveTier = (cleared: number) => ARCHIVE_TIERS[Math.min(cleared, 3)]!;

export type ArchiveRequest = { kind: 'sport'; mergeTarget?: ModelId; upgradeTarget?: ModelId } | { kind: 'focus'; slot: ArchiveSlot };
type CaseSource = ArchiveRequest | { kind: 'earned'; milestone: string };
type CommissionSource = { kind: 'commission'; model: ModelId; paidCents: number; txSeq: number };
/** A win of the day that brought no milestone item of its own. `day` is the player's calendar day; the price, Cash and protections of bought cases never touch it. */
type DailySource = { kind: 'daily'; day: number };
type Draw = { id: ModelId; duplicate: boolean; protection?: 'slot' | 'dry' | 'focus' | 'apparel' | 'legendary' | 'merge' | 'target' | 'target-pity' };
import { balanceBag, type BagClass } from "./equipmentBalance";
export type ArchiveCase = (CaseSource | CommissionSource | DailySource) & {
  seq: number;
  tier: ArchiveTier;
  draws: Draw[];
  ppHalf: number;
  cashCents: number;
  bagClassV1?: BagClass;
  masteryChest?: ChestReceipt;
  rarityTarget?: RarityTargetReceipt;
};

export interface ArchiveProgress {
  /** New careers only: an item gains its level by the player's own press. */
  manualMergeV1?: ManualMergeState;
  rarityPoolV1?:1|2|3|4|5|6|7;
  equipmentBalanceV1?:1;
  rarityTargetV1?:RarityTargetState;
  version: 1;
  mode: ArchiveMode;
  revision: number;
  racketChoiceV1?: RacketChoiceV1;
  racketRolesV1?: 1;
  rarityOverlapV1?: 1;
  equipmentMastery?: 1;
  outfitStyles?: 1;
  outfitPacing?: 2;
  economyPilotV1?: 1;
  /** Conservative economy challenger: set only with the pilot marker, on a fresh career. */
  economyChallengerV1?: 1;
  /** RPG & Incremental 3.0 TEST: set only with the pilot marker, on a fresh career; never with the challenger mark. */
  incremental3V1?: 1;
  duplicateFocusV1?: 1;
  /** Collection Mastery TEST: 1 = voluntary upgrade target with same-tier same-rarity duplicates;
   * 2 = the same plus a bounded protection on targeted chests. Fresh isolated careers only. */
  upgradeTargetV1?: 1 | 2;
  cashCommissionV1?: 1;
  equipmentJourneyV1?: 1;
  economyPilotHistory?: EconomyPilotHistory;
  /** Fresh comparable economy TEST only; independently replayed rated-result PP. */
  comparableEconomyV1?: SmoothEconomy;
  /** Fresh isolated earned task-PP TEST; never encoded in ordinary careers. */
  taskPPV1?: TaskPPLedger;
  /** Permanent sporting recognition, enrolled only at fresh ordinary V7 creation. */
  sportMasteryEnrolledV1?: 1;
  arenaWinTourTestV1?: 1;
  freeRespecAtV1?: number;
  ppHalf: number;
  carryHalf: number;
  // Stable candidate only: one compact eligibility bit per actually settled set.
  eligibility?: string;
  eligibleSets?: number;
  /** New careers from the club season on: the last day with a rewarded win and how many it had. Absent in every older save. */
  dailyWinsV1?: { day: number; used: number };
  cases: ArchiveCase[];
  owned: ModelId[];
  equipped: ArchiveLoadout;
  dry: Partial<Record<ArchiveTier, number>>;
  focus: Partial<Record<ModelId, number>>;
}

export const freshArchive = (mode: ArchiveMode): ArchiveProgress => ({
  version: 1, mode, revision: 0, ppHalf: 0, carryHalf: 0, ...(mode === 'sport-stable' ? { eligibility: '', eligibleSets: 0 } : {}), cases: [], owned: [], equipped: {}, dry: {}, focus: {},
});

export function archiveBonus(loadout: ArchiveLoadout): PrimaryAxes {
  const bonus = { power: 0, agility: 0, control: 0 };
  for (const slot of ARCHIVE_SLOTS) {
    const id = loadout[slot];
    if (id === undefined) continue;
    const model = archiveModel(id);
    bonus.power += model.bonus.power;
    bonus.agility += model.bonus.agility;
    bonus.control += model.bonus.control;
  }
  return bonus;
}

// Keep the previously rounded whole-kit stat budget, then transfer integer hundredths
// between Power and Control. Never independently round the two shifted half-cent values.
export function archiveBaseBudget(kit:ArchiveLoadout):{bonus:PrimaryAxes;transfer:number} {
  const id=kit.racket;
  if(!id||rarityPoolModel(id)||!racketRoleOf(id))return {bonus:archiveBonus(kit),transfer:0};
  const family=archiveFamilyId(id);
  return {bonus:archiveBonus({...kit,racket:family}),transfer:Math.round((archiveModel(id).bonus.power-archiveModel(family).bonus.power)*100)};
}
export function projectArchiveBudget(base:PrimaryAxes,neutral:PrimaryAxes,transfer:number):PrimaryAxes {
  return {power:(Math.round((base.power+neutral.power)*100)+transfer)/100,agility:Math.round((base.agility+neutral.agility)*100)/100,
    control:(Math.round((base.control+neutral.control)*100)-transfer)/100};
}
export function roundedArchiveAxes(base:PrimaryAxes,kit:ArchiveLoadout):PrimaryAxes {
  const {bonus,transfer}=archiveBaseBudget(kit);
  return projectArchiveBudget(base,bonus,transfer);
}

export const archivePrice = (tier: ArchiveTier, request: ArchiveRequest,p?:ArchiveProgress) => p?.rarityPoolV1&&request.kind==='sport'?RARITY_POOL_PRICE:tier * (request.kind === 'sport' ? 12 : 28);
/** Progress is derived from actual earned-PP Sport receipts, not a mutable counter.
 * One global target remains locked until an exact duplicate is received, including
 * a natural draw from a normal case. No target may pursue level IV/V. */
export const DUPLICATE_FOCUS_CASES=3;
export function duplicateFocusProgress(p:ArchiveProgress):{target:ModelId;cases:number}|undefined {
  if(p.duplicateFocusV1!==1)return;
  let active:{target:ModelId;cases:number}|undefined;
  for(const c of p.cases){
    if(c.kind==='sport' && c.mergeTarget){
      active={target:c.mergeTarget,cases:Math.min(DUPLICATE_FOCUS_CASES,(active?.cases??0)+1)};
    }
    if(active && c.draws.some(d=>d.duplicate&&d.id===active!.target)) active=undefined;
  }
  return active;
}
export function duplicateFocusEligible(p:ArchiveProgress,id:ModelId,tier:ArchiveTier):boolean {
  if(p.duplicateFocusV1!==1 || MODELS.get(id)?.tier!==tier || !p.owned.includes(id) || (masteryCopies(p.cases).get(id)??0)>=3)return false;
  const active=duplicateFocusProgress(p);
  return !active || active.target===id;
}
/** Collection Mastery TEST. The player may name one owned item (worn or not) as the upgrade target of a bought
 * Sport case. The target is locked until it actually reaches its next item level, so neither switching targets nor
 * switching equipment can farm progress. Only a draw that is already a natural, unprotected duplicate can become a
 * copy of the target: new models, Legendary rolls and every existing protection keep priority, and copies already
 * received are never consumed. Item power stays capped by the existing item level V. */
export const UPGRADE_PITY: Readonly<Record<ArchiveGrade, number>> = { common: 2, rare: 4, epic: 8, legendary: 12 };
export function upgradeTargetState(p: ArchiveProgress): { target: ModelId; level: number; sinceCopy: number } | undefined {
  if (!p.upgradeTargetV1) return;
  const copies = new Map<ModelId, number>();
  let active: { target: ModelId; level: number; sinceCopy: number } | undefined;
  for (const c of p.cases) {
    if (c.kind === 'sport' && c.upgradeTarget && !active) active = { target: c.upgradeTarget, level: masteryLevel(copies.get(c.upgradeTarget) ?? 0), sinceCopy: 0 };
    if (c.masteryChest) for (const d of c.draws) if (d.duplicate) copies.set(d.id, Math.min(10, (copies.get(d.id) ?? 0) + 1));
    if (!active) continue;
    if (c.draws.some(d => d.duplicate && d.id === active!.target)) active = { ...active, sinceCopy: 0 };
    else if (c.kind === 'sport' && c.upgradeTarget === active.target) active = { ...active, sinceCopy: active.sinceCopy + 1 };
    if (masteryLevel(copies.get(active.target) ?? 0) > active.level) active = undefined;
  }
  return active;
}
export function upgradeTargetEligible(p: ArchiveProgress, id: ModelId, tier: ArchiveTier): boolean {
  if (p.rarityPoolV1 || !p.upgradeTargetV1 || MODELS.get(id)?.tier !== tier || !p.owned.includes(id) || masteryLevel(masteryCopies(p.cases).get(id) ?? 0) >= 5) return false;
  const active = upgradeTargetState(p);
  return !active || active.target === id;
}
export function archivePurchaseAllowed(s: DeltaState, tier: ArchiveTier, request: ArchiveRequest, revision: number): boolean {
  const p = s.archive;
  if(p?.rarityPoolV1)return !s.draft&&p.revision===revision&&tier===archiveTier(s.cleared)&&request.kind==='sport'&&Object.keys(request).length===1&&p.ppHalf>=2*RARITY_POOL_PRICE;
  return Boolean(p && !s.draft && p.revision === revision && ARCHIVE_TIERS.includes(tier) &&
    tier <= archiveTier(s.cleared) && p.ppHalf >= 2 * archivePrice(tier, request) &&
    (request.kind === 'sport' && (!Object.hasOwn(request,'upgradeTarget') || !Object.hasOwn(request,'mergeTarget') && upgradeTargetEligible(p,request.upgradeTarget!,tier)) && (!Object.hasOwn(request,'mergeTarget') || s.cleared===ARCHIVE_TIERS.length && duplicateFocusEligible(p,request.mergeTarget!,tier)) || request.kind === 'focus' && p.mode === 'focus' && ARCHIVE_SLOTS.includes(request.slot) &&
      !p.owned.includes(archiveTarget(tier, request.slot))));
}

function ordinaryGrade(tier: ArchiveTier, roll: number): ArchiveGrade {
  const common = tier < 3 ? 80 : 79;
  if (roll < common) return 'common';
  if (roll < common + 19) return 'rare';
  return roll < common + 20 ? 'epic' : 'legendary';
}

/** RPG & Incremental 3.0 TEST only: bought sport cases at a tier with Legendary models since that tier's last
 * Legendary draw; the LEGENDARY_GUARANTEE-th one draws a Legendary not yet owned. Finite: six per tier. */
export const LEGENDARY_GUARANTEE = 15;
export function legendaryDryCases(p: ArchiveProgress, tier: ArchiveTier): number {
  let dry = 0;
  for (const c of p.cases) {
    if (c.tier !== tier) continue;
    if (c.draws.some(d => archiveModel(d.id).grade === 'legendary' && d.protection!=='merge' && d.protection!=='target' && d.protection!=='target-pity')) dry = 0;
    else if (c.kind === 'sport') dry++;
  }
  return dry;
}
function legendaryGuarantee(p: ArchiveProgress, tier: ArchiveTier, source: CaseSource, grade: string, owned: ReadonlySet<ModelId>) {
  if (p.incremental3V1 !== 1 || source.kind !== 'sport' || tier < 3 || grade === 'legendary' ||
      legendaryDryCases(p, tier) < LEGENDARY_GUARANTEE - 1) return undefined;
  const missing = ARCHIVE_MODELS.filter(model => model.tier === tier && model.grade === 'legendary' && !owned.has(model.id));
  return missing.length ? missing : undefined;
}

function settleCase(p: ArchiveProgress, seed: number, source: CaseSource, tier: ArchiveTier, seq: number, cashRoom: number): ArchiveProgress {
  const caseId = source.kind === 'earned' ? source.milestone : 'purchase:' + (p.cases.filter(c=>c.kind!=='commission'&&c.kind!=='daily').length + 1);
  const rng = new Mulberry32Rng(`${seed}:archive-v1:${tier}:${caseId}`);
  if(p.rarityPoolV1){
    const bag=p.equipmentBalanceV1===1&&source.kind==='earned'?balanceBag(p,seed):undefined;
    const draws=bag?.draws??[rarityPoolDraw(p,seed)],draw=draws[0]!;
    rng.nextInt(0,100);rng.nextInt(0,ARCHIVE_SLOTS.length);rng.nextInt(0,100);
    const bonus=masteryChest(tier,source.kind==='earned',rng.nextInt(0,100));
    const fixed=(p.rarityPoolV1===2||p.rarityPoolV1===3||p.rarityPoolV1===4||p.rarityPoolV1===5||(p.rarityPoolV1===6||p.rarityPoolV1===7))&&source.kind==='sport'?rarityPoolPaidBonus(p,seed):undefined;
    const chest={...bonus,bonusPpHalf:fixed?.bonusPpHalf??bonus.bonusPpHalf,pricePpHalf:source.kind==='earned'?0:2*RARITY_POOL_PRICE};
    const ppHalf=chest.bonusPpHalf-chest.pricePpHalf;
    const target=rarityTargetReceipt(p,draw,draws);
    const receipt:ArchiveCase={...source,tier,seq,draws,ppHalf,...(bag?{bagClassV1:bag.bagClass}:{}),cashCents:fixed?.cashCents??masteryChestCash(tier),masteryChest:chest,...(target?{rarityTarget:target}:{})};
    return {...p,ppHalf:p.ppHalf+ppHalf,owned:draws.every(d=>d.duplicate)?p.owned:[...p.owned,...draws.filter(d=>!d.duplicate).map(d=>d.id)],cases:[...p.cases,receipt]};
  }
  const owned = new Set(p.owned);
  const families = p.racketRolesV1===1 ? new Set<ModelId>(p.owned.map(archiveFamilyId)) : owned;
  // Independent domain: a role roll cannot consume a grade, slot, pity, PP or Cash roll.
  const exact = (id:ModelId):ModelId => p.racketRolesV1===1 && archiveModel(id).slot==='racket' && !racketRoleOf(id)
    ? `${tier}:racket:${archiveModel(id).grade}:${new Mulberry32Rng(`${seed}:racket-roles-v1:${tier}:${caseId}`).nextInt(0,2)===0?'drive':'precision'}` : id;
  const focus = { ...p.focus };
  const draw = (id: ModelId, protection?: Draw['protection']): Draw => {
    const duplicate = owned.has(id);
    owned.add(id);
    delete focus[id];
    return { id, duplicate, ...(protection ? { protection } : {}) };
  };
  const grade = ordinaryGrade(tier, rng.nextInt(0, 100));
  const slot = ARCHIVE_SLOTS[rng.nextInt(0, ARCHIVE_SLOTS.length)]!;
  const natural: ModelId = `${tier}:${slot}:${grade}`;
  // Draw the natural second before any replacement consumes RNG.
  const secondRoll = rng.nextInt(0, 100);
  const ppRoll = rng.nextInt(0, 100);
  let first:ModelId = exact(natural);
  let protection: Draw['protection'];
  const unownedApparel = (want: typeof ARCHIVE_GRADES[number]) => ARCHIVE_MODELS.filter(model =>
    model.tier === tier && model.grade === want && model.slot !== 'racket' && model.slot !== 'overgrip' && !owned.has(model.id));
  // TEST: reserve existing Tier 1 chest rewards for the first eligible incomplete collection,
  // never creating a reward event, overriding Legendary, or affecting other tiers.
  const eligibleSets = p.eligibleSets ?? 0;
  const wardrobeTarget = p.outfitPacing === 2 && tier === 1 && grade !== 'legendary' && source.kind !== 'focus'
    ? (['common', 'rare', 'epic'] as const)
      .filter(want => eligibleSets >= (want === 'epic' ? 125 : want === 'rare' ? 40 : 0))
      .map(unownedApparel).find(items => items.length > 0) : undefined;
  const legendary = legendaryGuarantee(p, tier, source, grade, families);
  if (legendary) {
    first = exact(legendary[rng.nextInt(0, legendary.length)]!.id);
    protection = 'legendary';
  } else if (wardrobeTarget?.length) {
    if (!wardrobeTarget.some(model => model.id === natural)) {
      first = wardrobeTarget[rng.nextInt(0, wardrobeTarget.length)]!.id;
      protection = 'apparel';
    }
  } else if (grade !== 'legendary' && families.has(natural)) {
    // The historical six-slot/family guarantee resolves BEFORE the role sub-pool.
    // Only Collection B targeting (below) requires ownership of the exact natural model.
    const missingSlots = ARCHIVE_SLOTS.filter(candidate => !p.owned.some(id => archiveModel(id).slot === candidate));
    if (missingSlots.length) {
      first = exact(`${tier}:${missingSlots[rng.nextInt(0, missingSlots.length)]!}:common`);
      protection = 'slot';
    } else if ((p.dry[tier] ?? 0) >= 2) {
      const eligible = ARCHIVE_MODELS.filter(model => model.tier === tier && model.grade !== 'legendary' && !families.has(model.id));
      if (eligible.length) {
        first = exact(eligible[rng.nextInt(0, eligible.length)]!.id);
        protection = 'dry';
      }
    }
  }
  // Only an unprotected natural duplicate can be replaced. Preserve every new
  // draw, Legendary draw, and original slot/dry/wardrobe/Legendary protection.
  if(source.kind==='sport' && source.mergeTarget && duplicateFocusEligible(p,source.mergeTarget,tier) &&
      !protection && grade!=='legendary' && owned.has(first) && first!==source.mergeTarget &&
      (duplicateFocusProgress(p)?.cases??0)+1>=DUPLICATE_FOCUS_CASES) {
    first=source.mergeTarget;
    protection='merge';
  }
  if (source.kind === 'sport' && source.upgradeTarget && upgradeTargetEligible(p, source.upgradeTarget, tier) && !protection && grade!=='legendary' &&
      owned.has(first) && first !== source.upgradeTarget) {
    const want = archiveModel(source.upgradeTarget).grade;
    if (archiveModel(first).grade === want) { first = source.upgradeTarget; protection = 'target'; }
    else if (p.upgradeTargetV1 === 2 && (upgradeTargetState(p)?.sinceCopy ?? 0) + 1 >= UPGRADE_PITY[want]) { first = source.upgradeTarget; protection = 'target-pity'; }
  }
  const draws = [draw(first, protection)];
  if (source.kind === 'focus') {
    const target = archiveTarget(tier, source.slot);
    const secondGrade = secondRoll < 85 ? 'rare' : tier >= 3 && secondRoll === 99 ? 'legendary' : 'epic';
    const misses = focus[target] ?? 0;
    if (!owned.has(target) && misses === 2) draws.push(draw(target, 'focus'));
    else {
      draws.push(draw(`${tier}:${source.slot}:${secondGrade}`));
      if (!owned.has(target)) focus[target] = misses + 1;
    }
  }
  const chest = p.equipmentMastery===1 ? masteryChest(tier,source.kind==='earned',ppRoll) : undefined;
  const ppHalf=chest?chest.bonusPpHalf-chest.pricePpHalf:
    source.kind === 'earned' ? 2 * tier * (ppRoll < 75 ? 3 : 7) : -2 * archivePrice(tier, source);
  const cashCents = chest?masteryChestCash(tier):Math.min(cashRoom, draws.reduce((sum, item) => sum + (item.duplicate
    ? Math.floor(tierPurse(tier - 1) * DUPLICATE_PERCENT[archiveModel(item.id).grade] / 100) : 0), 0));
  const receipt: ArchiveCase = { ...source, tier, seq, draws, ppHalf, cashCents, ...(chest?{masteryChest:chest}:{}) };
  return { ...p, owned: [...owned], focus, ppHalf: p.ppHalf + ppHalf, cases: [...p.cases, receipt],
    dry: { ...p.dry, [tier]: draws.every(item => p.racketRolesV1===1 ? families.has(archiveFamilyId(item.id)) : item.duplicate) ? Math.min(2, (p.dry[tier] ?? 0) + 1) : 0 } };
}

// Each block of 8 sets pays 4 PP times the mean original tier. Adding one
// half-unit per tier per set keeps mixed blocks exact across title transitions.
function recordLegacySets(p: ArchiveProgress, from: number, to: number, tier: ArchiveTier, history?: string): ArchiveProgress {
  if (p.mode === 'sport-stable') {
    const count = (history!.slice(from, to).match(/1/g) ?? []).length;
    const prior = p.eligibleSets!;
    p = { ...p, eligibility: history!.slice(0, to), eligibleSets: prior + count };
    from = prior;
    to = prior + count;
  }
  if (to === from) return p;
  const count = to - from;
  const remainder = to % 8;
  const total = p.carryHalf + count * tier;
  if (Math.floor(to / 8) === Math.floor(from / 8)) return { ...p, carryHalf: total };
  const partial = remainder * tier;
  const payable = total - partial;
  const whole = payable - payable % 2;
  return { ...p, carryHalf: partial + payable % 2, ppHalf: p.ppHalf + whole };
}

/** Legacy bits/carry still validate case, task and historical rights; smooth base PP replaces
 * only their wallet contribution. The independent receipt ledger is replayed through each case. */
function recordSets(p:ArchiveProgress,from:number,to:number,tier:ArchiveTier,history?:string,receipts?:readonly SmoothReceipt[]):ArchiveProgress {
  const legacy=recordLegacySets(p,from,to,tier,history);
  const old=p.comparableEconomyV1;
  if(!old)return legacy;
  let count=smoothCount(old.receipts),carryQuarter=old.carryQuarter,awardHalf=0;
  for(const receipt of receipts!.slice(from,to)){
    const next=smoothAdvance(carryQuarter,count,receipt,tier,old.v);
    count=next.count; carryQuarter=next.carryQuarter; awardHalf+=next.awardHalf;
  }
  return {...legacy,ppHalf:p.ppHalf+awardHalf,carryHalf:old.v>=2?0:legacy.carryHalf,comparableEconomyV1:{v:old.v,receipts:receipts!.slice(0,to),carryQuarter}};
}

function applyCase(s: DeltaState, p: ArchiveProgress, source: CaseSource, tier: ArchiveTier): DeltaState {
  const expanded = isExpandedLedger(s.athlete.economy);
  // Expanded v2 settles with unclipped cash and relies on atomic creditCash (returning `s` unchanged if headroom
  // is insufficient so neither PP nor case entitlements are consumed without credit); legacy v1 keeps cap clipping.
  const room = expanded ? MAX_TECHNICAL_LEDGER_CENTS : ledgerCreditHeadroom(s.athlete.economy);
  const archive = settleCase(p, s.athlete.createdAtMs, source, tier, s.matchSeq, room);
  const cash = archive.cases.at(-1)!.cashCents;
  if (!cash) return { ...s, archive };
  const txSeq = s.txSeq + 1;
  const credit = creditCash(s.athlete.economy, cash, 'delta:' + txSeq + ':archive-duplicate');
  return credit.applied ? { ...s, archive, txSeq, athlete: { ...s.athlete, economy: credit.ledger } } : s;
}

/** Rewarded wins a day. A milestone case counts as one of them and is never lost to the limit. */
export const DAILY_WINS = 5;
/** One common case: an item of the club's own series (95 common, 5 rare) and PP once in five. No Cash, no price, no protection counters. */
function settleDaily(p: ArchiveProgress, seed: number, tier: ArchiveTier, seq: number, day: number): ArchiveProgress {
  const rng = new Mulberry32Rng(`${seed}:daily-case-v1:${tier}:${seq}`);
  if(p.rarityPoolV1){
    // The legacy daily bonus uses its fourth roll. Do not tie bonus PP to rarity.
    rng.nextInt(0,100);rng.nextInt(0,ARCHIVE_SLOTS.length);rng.nextInt(0,2);
    const bonusPpHalf=rng.nextInt(0,100)<20?2*tier:0,bag=p.equipmentBalanceV1===1?balanceBag(p,seed):undefined,draws=bag?.draws??[rarityPoolDraw(p,seed)],target=rarityTargetReceipt(p,draws[0]!,draws);
    return {...p,ppHalf:p.ppHalf+bonusPpHalf,owned:draws.every(d=>d.duplicate)?p.owned:[...p.owned,...draws.filter(d=>!d.duplicate).map(d=>d.id)],cases:[...p.cases,{kind:'daily',day,tier,seq,draws,ppHalf:bonusPpHalf,...(bag?{bagClassV1:bag.bagClass}:{}),cashCents:0,masteryChest:{version:1,bonusPpHalf,pricePpHalf:0},...(target?{rarityTarget:target}:{})}]};
  }
  const grade = rng.nextInt(0, 100) < 95 ? 'common' : 'rare', slot = ARCHIVE_SLOTS[rng.nextInt(0, ARCHIVE_SLOTS.length)]!;
  const role = rng.nextInt(0, 2) === 0 ? 'drive' : 'precision', bonusPpHalf = rng.nextInt(0, 100) < 20 ? 2 * tier : 0;
  const id = `${tier}:${slot}:${grade}${slot === 'racket' && p.racketRolesV1 === 1 ? ':' + role : ''}` as ModelId;
  const duplicate = p.owned.includes(id), focus = { ...p.focus };
  delete focus[id];
  return { ...p, owned: duplicate ? p.owned : [...p.owned, id], focus, ppHalf: p.ppHalf + bonusPpHalf, cases: [...p.cases,
    { kind: 'daily', day, tier, seq, draws: [{ id, duplicate }], ppHalf: bonusPpHalf, cashCents: 0, masteryChest: { version: 1, bonusPpHalf, pricePpHalf: 0 } }] };
}
/** After a settled win of a career that has daily cases. A clock moved back gives nothing until the calendar catches up; the win itself is never touched. */
export function grantDailyCase(before: DeltaState, after: DeltaState, day: number): DeltaState {
  const p = after.archive, was = p?.dailyWinsV1;
  if (!p || !was || after.wins !== before.wins + 1 || after.matchSeq !== before.matchSeq + 1 || !Number.isSafeInteger(day) || day < 1 || day < was.day) return after;
  const used = day === was.day ? was.used : 0;
  if (used >= DAILY_WINS) return after;
  const next = p.cases.some(c => c.kind === 'earned' && c.seq === after.matchSeq) ? p : settleDaily(p, after.athlete.createdAtMs, archiveTier(before.cleared), after.matchSeq, day);
  return { ...after, archive: { ...next, dailyWinsV1: { day, used: used + 1 } } };
}
/** Calendar day on the player's own clock. */
export const dayOfClock = (at: number): number => Math.floor((at - new Date(at).getTimezoneOffset() * 60_000) / 86_400_000);
/** Rewarded wins of the last day that had one. */
export function dailyWinsToday(s: DeltaState): { used: number; of: number } | undefined {
  const was = s.archive?.dailyWinsV1;
  return was && was.used > 0 ? { used: was.used, of: DAILY_WINS } : undefined;
}
/** Rewarded wins left today; undefined for a career without daily cases. */
export function dailyWinsLeft(s: DeltaState, at: number): number | undefined {
  const was = s.archive?.dailyWinsV1, day = dayOfClock(at);
  return was && (day < was.day ? 0 : day === was.day ? DAILY_WINS - was.used : DAILY_WINS);
}

export function settleArchiveMatch(before: DeltaState, after: DeltaState, entitlement: EquipmentCase | undefined, reward = after.last?.archiveReward,smoothReceipt?:SmoothReceipt): DeltaState {
  const p = before.archive!;
  const tier = archiveTier(before.cleared);
  const history = p.mode === 'sport-stable' ? p.eligibility! + (reward === 'career' ? '1' : '0') : undefined;
  if(Boolean(p.comparableEconomyV1)!==Boolean(smoothReceipt)||smoothReceipt&&(!validSmoothReceipt(smoothReceipt)||p.comparableEconomyV1!.receipts.some(r=>r.matchId===smoothReceipt.matchId)))return before;
  const receipts=p.comparableEconomyV1&&smoothReceipt?[...p.comparableEconomyV1.receipts,smoothReceipt]:undefined;
  const archive = { ...recordSets(p, before.matchSeq, after.matchSeq, tier, history,receipts), revision: p.revision + 1 };
  const settled = entitlement ? applyCase(after, archive, { kind: 'earned', milestone: entitlement.id }, tier) : {...after,archive};
  if(settled===after)return before;
  if(p.economyPilotV1!==1)return settled;
  const economyPilotHistory=appendPilotHistory(before,settled);
  if(!economyPilotHistory)return before;
  const withHistory={...settled,archive:{...settled.archive!,economyPilotHistory}};
  const earned=pilotEarnedPP(withHistory)-pilotEarnedPP(before);
  if(earned<0||(earned>0&&(smoothReceipt?smoothReceipt.mark==='none':reward!=='career')))return before;
  return {...withHistory,archive:{...withHistory.archive,ppHalf:withHistory.archive.ppHalf+2*earned}};
}

/** RPG & Incremental 3.0 TEST: Cash price of commissioning one missing model of a tier. */
export const COMMISSION_BASE_CENTS = 150_000;
export const commissionPrice = (id: ModelId) => { const m=archiveModel(id); if(m.grade==='legendary')throw new Error('Legendary is case-only'); return COMMISSION_BASE_CENTS * 2 ** (m.tier - 1) * ({common:1,rare:2,epic:4}[m.grade]); };
const commissionTx=(seq:number,id:ModelId,paid:number)=>'delta:'+seq+':archive-commission:'+id+':'+paid;
/** Post-Crown, 3.0 only: a reached tier's missing non-Legendary model, paid in earned Cash. Legendaries stay case-only. */
export function commissionAllowed(s: DeltaState, id: ModelId, revision: number, cashCents = s.athlete.economy.cashCents): boolean {
  const p = s.archive, model = MODELS.get(id);
  return Boolean(p && model && !racketRoleOf(id) && !p.racketRolesV1 && p.incremental3V1 === 1 && p.cashCommissionV1===1 && (!Object.hasOwn(p,'duplicateFocusV1') || p.equipmentJourneyV1===1&&p.duplicateFocusV1===1) && p.mode === 'sport-stable' && !s.draft &&
    p.revision === revision && s.cleared >= ARCHIVE_TIERS.length && model.grade !== 'legendary' &&
    model.tier <= archiveTier(s.cleared) && !p.owned.includes(id) && cashCents >= commissionPrice(id));
}
function settleCommission(p: ArchiveProgress, id: ModelId, seq: number, txSeq:number): ArchiveProgress {
  const model = archiveModel(id), focus = { ...p.focus };
  delete focus[id];
  const receipt: ArchiveCase = { kind: 'commission', model: id, paidCents: commissionPrice(id), txSeq, tier: model.tier, seq,
    draws: [{ id, duplicate: false }], ppHalf: 0, cashCents: 0 };
  return { ...p, owned: [...p.owned, id], focus, cases: [...p.cases, receipt] };
}
/** Missing models a 3.0 career could commission now, cheapest tier first. */
export function commissionOptions(s: DeltaState, tier?: ArchiveTier): ModelId[] {
  const p = s.archive;
  if (!p) return [];
  return ARCHIVE_MODELS.filter(m => (tier === undefined || m.tier === tier) &&
    commissionAllowed(s, m.id, p.revision, Number.MAX_SAFE_INTEGER)).map(m => m.id).sort((a,b)=>commissionPrice(a)-commissionPrice(b));
}
export function commissionArchiveModel(s: DeltaState, id: ModelId, revision: number): DeltaState {
  if (!commissionAllowed(s, id, revision)) return s;
  const txSeq = s.txSeq + 1;
  const debit = debitCash(s.athlete.economy, commissionPrice(id), commissionTx(txSeq,id,commissionPrice(id)));
  if (!debit.applied) return s;
  return { ...s, txSeq, athlete: { ...s.athlete, economy: debit.ledger },
    archive: settleCommission({ ...s.archive!, revision: revision + 1 }, id, s.matchSeq,txSeq) };
}

export function buyArchiveCase(s: DeltaState, tier: ArchiveTier, request: ArchiveRequest, revision: number): DeltaState {
  if (!archivePurchaseAllowed(s, tier, request, revision)) return s;
  return applyCase(s, { ...s.archive!, revision: revision + 1 }, request, tier);
}

export function equipArchiveModel(s: DeltaState, id: ModelId, revision: number): DeltaState {
  const p = s.archive;
  if (!p || s.draft || revision !== p.revision || !p.owned.includes(id)) return s;
  const slot = archiveModel(id).slot;
  if (p.equipped[slot] === id) return s;
  return { ...s, archive: { ...p, revision: revision + 1, equipped: { ...p.equipped, [slot]: id } } };
}

export function initEquipmentMastery(s:DeltaState, outfitStyles = false, outfitPacing = false):DeltaState {
  const p=s.archive;
  // The profile arms only during fresh career construction before any draw.
  return !p || p.mode!=='sport-stable' || s.matchSeq!==0 || s.txSeq!==0 || s.draft || p.cases.length || p.equipmentMastery
    ? s : {...s,archive:{...p,equipmentMastery:1,...(outfitStyles?{outfitStyles:1 as const,...(outfitPacing?{outfitPacing:2 as const}:{})}:{})}};
}

/** Fresh, explicit pilot profile only. Never mutates an existing archive. */
export function initEconomyPilot(s:DeltaState,challenger:boolean|'rpg3'=false,duplicateFocus=false,cashCommission=false,equipmentJourney=false):DeltaState {
  const p=s.archive;
  return !p||p.mode!=='sport-stable'||p.equipmentMastery!==1||p.outfitStyles!==1||p.outfitPacing!==2||
    s.matchSeq!==0||s.txSeq!==0||p.revision!==0||s.draft||s.last||p.cases.length||p.economyPilotV1!==undefined||p.economyPilotHistory!==undefined||
    Object.hasOwn(p,'economyChallengerV1')||Object.hasOwn(p,'incremental3V1') || Object.hasOwn(p,'cashCommissionV1') || Object.hasOwn(p,'equipmentJourneyV1') ||
    equipmentJourney!==(duplicateFocus&&cashCommission) || equipmentJourney&&challenger!=='rpg3'
    ?s:{...s,archive:{...p,economyPilotV1:1,...(challenger==='rpg3'?{incremental3V1:1 as const,...(duplicateFocus?{duplicateFocusV1:1 as const}:{}),...(cashCommission?{cashCommissionV1:1 as const}:{}),...(equipmentJourney?{equipmentJourneyV1:1 as const}:{})}:challenger?{economyChallengerV1:1 as const}:{}),economyPilotHistory:freshEconomyPilotHistory()}};
}

/** Collection Mastery TEST: arms the upgrade target on a fresh RPG3 pilot archive, before any case. */
export function initUpgradeTarget(s: DeltaState, variant: 1 | 2): DeltaState {
  const p = s.archive;
  return !p || p.incremental3V1 !== 1 || Object.hasOwn(p, 'duplicateFocusV1') || Object.hasOwn(p, 'cashCommissionV1') || Object.hasOwn(p, 'upgradeTargetV1') || p.cases.length || p.revision !== 0 || s.matchSeq !== 0
    ? s : { ...s, archive: { ...p, upgradeTargetV1: variant } };
}

export function initRacketRoles(s:DeltaState):DeltaState {
  const p=s.archive;
  if(!p || p.mode!=='sport-stable' || p.equipmentMastery!==1 || p.upgradeTargetV1!==2 || p.incremental3V1!==1 ||
    p.revision!==0 || p.owned.length || p.cases.length || s.matchSeq!==0 || s.txSeq!==0 || s.last || s.draft ||
    Object.hasOwn(p,'racketRolesV1') || Object.hasOwn(p,'racketChoiceV1') || Object.hasOwn(p,'cashCommissionV1') || Object.hasOwn(p,'duplicateFocusV1'))return s;
  return {...s,archive:{...p,racketRolesV1:1}};
}

/** Construction only: no migration of earned inventory or a signed career. */
export function initRarityOverlap(s:DeltaState):DeltaState {
  const p=s.archive;
  if(!p||p.racketRolesV1!==1||p.revision!==0||p.cases.length||p.owned.length||Object.keys(p.equipped).length||
     s.matchSeq!==0||s.txSeq!==0||s.last||s.draft||Object.hasOwn(p,'rarityOverlapV1'))return s;
  return {...s,archive:{...p,rarityOverlapV1:1}};
}

function nativeMilestones(s: DeltaState): Set<string> {
  const expected = new Set<string>();
  for (let chapter = 0; chapter < ARCHIVE_TIERS.length; chapter++) {
    const qualifiers = chapter < s.cleared ? 2 : chapter === s.cleared ? Math.min(s.localWins, 2) : 0;
    if (qualifiers) expected.add(chapter === 0 ? 'milestone:first-win' : `win:${chapter}:1`);
    if (qualifiers === 2) expected.add(`win:${chapter}:2`);
    if (chapter < s.cleared) expected.add(`milestone:title:${chapter + 1}`);
  }
  for (const cup of s.arenaMedals ?? []) expected.add('milestone:cup:' + cup);
  return expected;
}

export function validArchive(s: DeltaState): boolean {
  const p = s.archive;
  if (p === undefined) return !s.draft?.archiveLoadout && !s.last?.archiveLoadout;
  const e = s.equipment;
  if (!p || p.version !== 1 || (p.mode !== 'sport' && p.mode !== 'focus' && p.mode !== 'sport-stable') ||
      s.sportingEngine !== 'causal_v4' || s.rpg?.model !== 'A' || s.rpg.allocation !== 'T1' || !s.world?.functional ||
      s.world.importedSets !== 0 || s.sportResearch !== undefined || s.workshop !== undefined ||
      !e?.rewardPolicy || e.equipped !== 'borrowed' || e.owned.length !== 1 || e.cases.length ||
      e.frameResearch !== undefined || !Number.isSafeInteger(p.revision) ||
      !Array.isArray(p.cases) || !Array.isArray(p.owned)) return false;

  if (p.mode === 'sport-stable') {
    if (typeof p.eligibility !== 'string' || p.eligibility.length !== s.matchSeq ||
        /[^01]/.test(p.eligibility) || p.eligibleSets !== (p.eligibility.match(/1/g) ?? []).length) return false;
    if (s.last) {
      const kind = s.last.archiveReward;
      const shutout = s.last.match.winner === 'opponent_pair' && s.last.match.finalScore.gamesPlayer === 0;
      if ((kind !== 'career' && kind !== 'practice' && kind !== 'shutout') ||
          (p.eligibility.at(-1) === '1') !== (kind === 'career') ||
          (kind === 'career' && shutout) || (kind === 'shutout' && !shutout)) return false;
    }
  } else if (p.eligibility !== undefined || p.eligibleSets !== undefined || s.last?.archiveReward !== undefined) return false;

  if (!validManualMerge(s)||!validRarityTargetHistory(s)) return false;
  const expected = nativeMilestones(s);
  const elite = { styles: 0, mastery: 0 };
  const completed = s.tour?.eliteCompleted;
  const cap = ledgerCapFor(s.athlete.economy);
  const prov = s.athlete.economy.legacyProvenance;
  if(Object.hasOwn(p,'comparableEconomyV1')&&(!validSmoothEconomy(p.comparableEconomyV1,s.matchSeq)||p.mode!=='sport-stable'||p.economyPilotV1!==1||p.rarityPoolV1!==7||s.roadV1?.comparableV1!==1||
    p.comparableEconomyV1.receipts.some((r,i)=>r.mark==='protected'&&p.eligibility?.[i]!=='1')))return false;
  let replay = freshArchive(p.mode);
  if(p.comparableEconomyV1)replay={...replay,comparableEconomyV1:freshSmoothEconomy(p.comparableEconomyV1.v)};
  if(Object.hasOwn(p,'racketRolesV1')){
    if(p.racketRolesV1!==1 || p.upgradeTargetV1!==2 || p.equipmentMastery!==1 || Object.hasOwn(p,'racketChoiceV1'))return false;
    replay={...replay,racketRolesV1:1};
  }
  if(Object.hasOwn(p,'rarityOverlapV1')){
    if(p.rarityOverlapV1!==1 || p.racketRolesV1!==1)return false;
    replay={...replay,rarityOverlapV1:1};
  }
  if(Object.hasOwn(p,'rarityPoolV1')){
    if((p.rarityPoolV1!==1&&p.rarityPoolV1!==2&&p.rarityPoolV1!==3&&p.rarityPoolV1!==4&&p.rarityPoolV1!==5&&(p.rarityPoolV1!==6&&p.rarityPoolV1!==7))||p.rarityOverlapV1!==1||p.racketRolesV1!==1||p.upgradeTargetV1!==2||!p.manualMergeV1||p.cashCommissionV1||p.duplicateFocusV1)return false;
    replay={...replay,rarityPoolV1:p.rarityPoolV1};
  }
  if(Object.hasOwn(p,'equipmentBalanceV1')){if(p.equipmentBalanceV1!==1||p.rarityPoolV1!==7)return false;replay={...replay,equipmentBalanceV1:1};}
  const mastery=p.equipmentMastery;
  if (p.outfitPacing !== undefined && (p.outfitPacing !== 2 || p.outfitStyles !== 1)) return false;
  if (p.outfitStyles !== undefined && (p.outfitStyles !== 1 || mastery !== 1)) return false;
  if(mastery!==undefined){
    if(mastery!==1 || p.mode!=='sport-stable' || !isExpandedLedger(s.athlete.economy) || prov) return false;
    replay={...replay,equipmentMastery:1,...(p.outfitPacing === 2 ? {outfitPacing:2 as const}:{})};
    if(p.incremental3V1===1) replay={...replay,incremental3V1:1,...(p.duplicateFocusV1===1?{duplicateFocusV1:1 as const}:{}),...(p.cashCommissionV1===1?{cashCommissionV1:1 as const}:{}),...(p.equipmentJourneyV1===1?{equipmentJourneyV1:1 as const}:{}),...(p.upgradeTargetV1?{upgradeTargetV1:p.upgradeTargetV1}:{})};
  }
  if(p.economyPilotV1!==undefined&&(p.economyPilotV1!==1||p.outfitPacing!==2))return false;
  if(Object.hasOwn(p,'economyChallengerV1')&&(p.economyChallengerV1!==1||p.economyPilotV1!==1))return false;
  if(Object.hasOwn(p,'incremental3V1')&&(p.incremental3V1!==1||p.economyPilotV1!==1||Object.hasOwn(p,'economyChallengerV1')))return false;
  if(Object.hasOwn(p,'duplicateFocusV1')&&(p.duplicateFocusV1!==1||p.incremental3V1!==1))return false;
  if(Object.hasOwn(p,'cashCommissionV1')&&(p.cashCommissionV1!==1||p.incremental3V1!==1||Object.hasOwn(p,'duplicateFocusV1')&&p.equipmentJourneyV1!==1))return false;
  if(Object.hasOwn(p,'upgradeTargetV1')&&(p.upgradeTargetV1!==1&&p.upgradeTargetV1!==2||p.incremental3V1!==1||Object.hasOwn(p,'duplicateFocusV1')||Object.hasOwn(p,'cashCommissionV1')))return false;
  if(Object.hasOwn(p,'equipmentJourneyV1')&&(p.equipmentJourneyV1!==1||p.duplicateFocusV1!==1||p.cashCommissionV1!==1||p.incremental3V1!==1))return false;
  if((p.economyPilotV1===1)!==(p.economyPilotHistory!==undefined))return false;
  const pilotCredits=p.economyPilotV1===1?readEconomyPilotCredits(s):undefined;
  if(p.economyPilotV1===1&&!pilotCredits)return false;
  const taskPP=p.taskPPV1;
  if(Object.hasOwn(p,'arenaWinTourTestV1')&&(p.arenaWinTourTestV1!==1||p.rarityPoolV1!==7||p.sportMasteryEnrolledV1!==1))return false;
  if(Object.hasOwn(p,'lawWaveTestV1')||Object.hasOwn(p,'sportMasteryEnrolledV1')&&(p.sportMasteryEnrolledV1!==1||p.rarityPoolV1!==7))return false;
  if(Object.hasOwn(p,'taskPPV1')&&(p.rarityPoolV1!==7||p.incremental3V1!==1||!validateTaskPP(taskPP,s.matchSeq,p.eligibility,p.comparableEconomyV1?.v===3)))return false;
  if(Object.hasOwn(p,"freeRespecAtV1")&&(!taskPP||!Number.isSafeInteger(p.freeRespecAtV1)||p.freeRespecAtV1!<s.athlete.createdAtMs||p.freeRespecAtV1!>s.clockMs))return false;
  const taskCredits=new Map(taskPP?.receipts.map(r=>[r.seq,taskPPAmount(r)])??[]);
  // Home credits belong to the exact inter-case ordinal, not to the next match.
  // A purchase must never be funded by a later drill at the same match sequence.
  const homes=taskPP?.home??[];
  if(homes.some(h=>h.caseIndex>p.cases.length||
    (h.caseIndex>0&&p.cases[h.caseIndex-1]!.seq>h.seq)||
    (h.caseIndex<p.cases.length&&(p.cases[h.caseIndex]!.seq<h.seq||
      p.cases[h.caseIndex]!.seq===h.seq&&['earned','daily'].includes(p.cases[h.caseIndex]!.kind)))))return false;
  let homeIndex=0;
  const applyHomesThrough=(caseIndex:number)=>{
    while(homeIndex<homes.length&&homes[homeIndex]!.caseIndex<=caseIndex){
      replay={...replay,ppHalf:replay.ppHalf+2*taskPPHomeAmount(homes[homeIndex++]!)};
    }
  };
  let creditSeq=0;
  const applyPilotThrough=(to:number)=>{
    if(!pilotCredits&&!taskPP)return;
    let pp=0;
    for(let i=creditSeq+1;i<=to;i++){const c=pilotCredits?.get(i);if(c)pp+=c.elitePP+c.latePP;pp+=taskCredits.get(i)??0;}
    creditSeq=to;replay={...replay,ppHalf:replay.ppHalf+2*pp};
  };
  let seq = 0;
  let cleared = 0;
  let cash = 0;
  let caseIdx = 0;
  let matchedProvClips = 0;
  let dailyDay = 0, dailyUsed = 0;
  let commissioned = 0, previousCommissionTx=0;
  const ledger=s.athlete.economy, commissionReceipts=new Set<string>();
  const deltaTxs=ledger.processedTxIds.map(id=>/^delta:(\d+):/.exec(id)?.[1]).filter(x=>x!==undefined).map(Number);
  const earliestDelta=deltaTxs.length?Math.min(...deltaTxs):Number.MAX_SAFE_INTEGER;
  for (const entry of p.cases) {
    if(p.rarityPoolV1===3||p.rarityPoolV1===4||p.rarityPoolV1===5||(p.rarityPoolV1===6||p.rarityPoolV1===7))replay=rarityTargetAtCase(replay,p,caseIdx);
    if (!entry || !Number.isSafeInteger(entry.seq) || entry.seq < seq || entry.seq > s.matchSeq) return false;
    const tier = archiveTier(cleared);
    replay = recordSets(replay, seq, entry.seq, tier, p.eligibility,p.comparableEconomyV1?.receipts);
    applyPilotThrough(entry.seq);
    applyHomesThrough(caseIdx);
    if (entry.kind === 'commission') {
      const model = MODELS.get(entry.model);
      if (p.cashCommissionV1 !== 1 || racketRoleOf(entry.model) || !ledger.incAuthority || !model || cleared < ARCHIVE_TIERS.length || model.grade === 'legendary' ||
          entry.tier !== model.tier || replay.owned.includes(entry.model) || entry.paidCents !== commissionPrice(entry.model) || !Number.isSafeInteger(entry.txSeq) || entry.txSeq<=previousCommissionTx || entry.txSeq>s.txSeq) return false;
      seq = entry.seq;
      const tx=commissionTx(entry.txSeq,entry.model,entry.paidCents);
      if((ledger.processedTxIds.length<200||entry.txSeq>=earliestDelta)&&!ledger.processedTxIds.includes(tx))return false;
      commissionReceipts.add(tx);previousCommissionTx=entry.txSeq;
      replay = settleCommission(replay, entry.model, seq,entry.txSeq);
      if (JSON.stringify(replay.cases.at(-1)) !== JSON.stringify(entry)) return false;
      commissioned += entry.paidCents;
      caseIdx++;
      continue;
    }
    if (entry.kind === 'daily') {
      if (!p.dailyWinsV1 || entry.seq <= seq || entry.tier !== tier || !Number.isSafeInteger(entry.day) || entry.day < dailyDay || p.economyPilotHistory?.wins[entry.seq - 1] !== '1') return false;
      dailyUsed = entry.day === dailyDay ? dailyUsed + 1 : 1; dailyDay = entry.day; seq = entry.seq;
      if (dailyUsed > DAILY_WINS) return false;
      replay = settleDaily(replay, s.athlete.createdAtMs, tier, seq, entry.day);
      if (JSON.stringify(replay.cases.at(-1)) !== JSON.stringify(entry)) return false;
      caseIdx++;
      continue;
    }
    let source: CaseSource;
    let title = false;
    if((Object.hasOwn(entry,'mergeTarget')||Object.hasOwn(entry,'upgradeTarget')) && entry.kind!=='sport')return false;
    if (entry.kind === 'earned') {
      if ((p.mode === 'sport-stable' && p.eligibility![entry.seq - 1] !== '1'&&!independentComparableLocalMilestone(s,entry.seq,entry.milestone)) || entry.seq <= seq || entry.tier !== tier || typeof entry.milestone !== 'string' || earningTier(entry.milestone) + 1 !== tier) return false;
      const id = entry.milestone;
      if (/^milestone:elite:(styles|mastery):[1-9][0-9]*$/.test(id)) {
        const format = id.split(':')[2] as keyof typeof elite;
        if (cleared !== 4 || id !== `milestone:elite:${format}:${++elite[format]}` || elite[format] > (completed?.[format] ?? 0)) return false;
      } else if (!expected.delete(id)) return false;
      const firstQualifier = cleared === 0 ? 'milestone:first-win' : `win:${cleared}:1`;
      title = id === `milestone:title:${cleared + 1}`;
      if ((title && expected.has(`win:${cleared}:2`)) ||
          (id === `win:${cleared}:2` && expected.has(firstQualifier)) ||
          (id.startsWith('milestone:cup:') && cleared !== 4)) return false;
      source = { kind: 'earned', milestone: id };
    } else {
      if (entry.kind !== 'sport' && entry.kind !== 'focus') return false;
      source = entry.kind === 'focus' ? { kind: 'focus', slot: entry.slot } : { kind: 'sport', ...(Object.hasOwn(entry,'mergeTarget')?{mergeTarget:entry.mergeTarget}:{}), ...(Object.hasOwn(entry,'upgradeTarget')?{upgradeTarget:entry.upgradeTarget}:{}) };
      if (!archivePurchaseAllowed({ ...s, cleared, draft: null, archive: replay }, entry.tier, source, replay.revision)) return false;
    }
    seq = entry.seq;
    if (title) cleared++;
    replay = settleCase(replay, s.athlete.createdAtMs, source, entry.tier, seq, cap);
    const actual = replay.cases.at(-1)!;
    if (Object.hasOwn(actual,'bagClassV1')!==Object.hasOwn(entry,'bagClassV1')||actual.bagClassV1!==entry.bagClassV1||actual.ppHalf !== entry.ppHalf || JSON.stringify(actual.draws) !== JSON.stringify(entry.draws) ||
        JSON.stringify(actual.masteryChest)!==JSON.stringify(entry.masteryChest) || JSON.stringify(actual.rarityTarget)!==JSON.stringify(entry.rarityTarget) ||
        !Number.isSafeInteger(entry.cashCents) || entry.cashCents < 0 || entry.cashCents > actual.cashCents) return false;
    const hasProvClip = Boolean(prov?.clippedArchiveCases && Object.hasOwn(prov.clippedArchiveCases, caseIdx));
    if (entry.cashCents !== actual.cashCents) {
      if(mastery) return false;
      const allowedByCurrentCap = s.athlete.economy.lifetimeEarnedCents === cap;
      const allowedByLegacyProv = Boolean(
        s.athlete.economy.ledgerVersion === 2 &&
        prov &&
        prov.priorLifetimeEarnedCents === LEGACY_LEDGER_CAP_CENTS &&
        caseIdx < prov.archiveCasesCount &&
        entry.seq <= prov.migratedAtMatchSeq &&
        hasProvClip &&
        prov.clippedArchiveCases![caseIdx] === entry.cashCents,
      );
      if (!allowedByCurrentCap && !allowedByLegacyProv) return false;
      if (allowedByLegacyProv) matchedProvClips++;
    } else if (hasProvClip) {
      return false;
    }
    if (entry.cashCents > cap - cash) return false;
    cash += entry.cashCents;
    caseIdx++;
  }
  if (Object.hasOwn(p, 'dailyWinsV1')) {
    const d = p.dailyWinsV1;
    if (!d || Object.keys(d).sort().join() !== 'day,used' || p.incremental3V1 !== 1 || !Number.isSafeInteger(d.day) || !Number.isInteger(d.used) || d.day < 0 || d.used < 0 || d.used > DAILY_WINS ||
        (d.used === 0) !== (d.day === 0) || d.day < dailyDay || (d.day === dailyDay && d.used < dailyUsed) || d.used > s.wins) return false;
  }
  if (prov?.clippedArchiveCases && matchedProvClips !== Object.keys(prov.clippedArchiveCases).length) return false;
  replay = recordSets(replay, seq, s.matchSeq, archiveTier(cleared), p.eligibility,p.comparableEconomyV1?.receipts);
  applyPilotThrough(s.matchSeq);
  applyHomesThrough(caseIdx);
  if (expected.size || cleared !== s.cleared || elite.styles + elite.mastery !== Math.min(ELITE_CASE_CAP, (completed?.styles ?? 0) + (completed?.mastery ?? 0)) ||
      cash > s.athlete.economy.lifetimeEarnedCents || p.cashCommissionV1===1 && commissioned > ledger.lifetimeSpentCents-((ledger.incAuthority?.spentCents??0)-(ledger.incAuthority?.refundedCents??0)) || ledger.processedTxIds.some(id=>typeof id==='string'&&id.includes(':archive-commission:')&&!commissionReceipts.has(id)) || p.revision < s.matchSeq + p.cases.filter(c => c.kind !== 'earned' && c.kind !== 'daily').length + (p.manualMergeV1?.claims.length ?? 0) ||
      JSON.stringify(replay.comparableEconomyV1)!==JSON.stringify(p.comparableEconomyV1)||replay.eligibleSets !== p.eligibleSets || replay.eligibility !== p.eligibility || replay.ppHalf !== p.ppHalf || replay.carryHalf !== p.carryHalf || JSON.stringify(replay.owned) !== JSON.stringify(p.owned) ||
      JSON.stringify(replay.dry) !== JSON.stringify(p.dry) || JSON.stringify(replay.focus) !== JSON.stringify(p.focus)) return false;
  const validLoadout = (loadout: ArchiveLoadout | undefined, owned: readonly ModelId[]) => Boolean(loadout &&
    !Array.isArray(loadout) && typeof loadout === 'object' && Object.entries(loadout).every(([slot, id]) => MODELS.get(id)?.slot === slot && owned.includes(id) && Boolean(rarityPoolModel(id))===Boolean(p.rarityPoolV1)));
  if (!validLoadout(p.equipped, p.owned) ||
      (hasRacketChoiceV1(p) && !readRacketChoiceV1(p.racketChoiceV1,p))) return false;
  if (s.draft && JSON.stringify(s.draft.archiveLoadout) !== JSON.stringify(p.equipped)) return false;
  if (s.last) {
    const priorOwned = p.cases.filter(c => c.seq < s.matchSeq).flatMap(c => c.draws.map(item => item.id));
    if (!validLoadout(s.last.archiveLoadout, priorOwned)) return false;
    const rpg = s.last.match.rpg;
    if (!rpg) return false;
    const axes=withPrimeQuick(roundedArchiveAxes(rpg.competence,s.last.archiveLoadout!),s.last.primeQuickV1);
    if ((['power','agility','control'] as const).some(axis=>s.last!.athleteAxes[axis]!==axes[axis]))return false;
  }
  return true;
}

/**
 * Computes the exact set of pre-migration clipped archive receipts on an already-validated v1 save.
 * Only non-empty when the v1 save actually reached `LEGACY_LEDGER_CAP_CENTS` and clipped >= 1 case.
 */
export function collectArchiveLegacyClips(s: DeltaState): Record<number, number> | undefined {
  const p = s.archive;
  if (!p || s.athlete.economy.lifetimeEarnedCents !== LEGACY_LEDGER_CAP_CENTS) return undefined;
  let replay = freshArchive(p.mode);
  let seq = 0;
  let cleared = 0;
  const clips: Record<number, number> = {};
  let found = false;
  for (let i = 0; i < p.cases.length; i++) {
    const entry = p.cases[i]!;
    const tier = archiveTier(cleared);
    replay = recordSets(replay, seq, entry.seq, tier, p.eligibility,p.comparableEconomyV1?.receipts);
    const source: CaseSource = entry.kind === 'earned'
      ? { kind: 'earned', milestone: entry.milestone }
      : entry.kind === 'focus'
        ? { kind: 'focus', slot: entry.slot }
        : { kind: 'sport' };
    const title = entry.kind === 'earned' && entry.milestone === `milestone:title:${cleared + 1}`;
    seq = entry.seq;
    if (title) cleared++;
    replay = settleCase(replay, s.athlete.createdAtMs, source, entry.tier, seq, LEGACY_LEDGER_CAP_CENTS);
    const actual = replay.cases.at(-1)!;
    if (entry.cashCents < actual.cashCents) {
      clips[i] = entry.cashCents;
      found = true;
    }
  }
  return found ? clips : undefined;
}
