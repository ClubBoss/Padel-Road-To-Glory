import { architectureSpend, investedFrame, validArchitecture, type ArchitectureResearch } from './architectureResearch';
import { ELITE_CASE_CAP } from '../v10d/career';
import { Mulberry32Rng } from '../../adapters/rng/prng';
import { debitCash } from '../../core/economy/ledger';
import type { PrimaryAxes } from '../../core/types';
import type { DeltaState } from '../w19/deltaEngine';
import type { FramePrize } from '../v9a/earnedFrames';
import { BASIC_CASH_CENTS, CASE_POINT_PRICE, CASE_POOLS, FRAMES, isFrame, type FrameId, type PoolId } from './catalog';

interface CaseReceipt {
  item: FrameId;
  points: number;
}

export interface EquipmentCase {
  id: string;
  pool: PoolId;
  seq?: number;
  receipt?: CaseReceipt;
  /** Research-only deterministic case receipt, never drawn by the accepted route. */
  target?: FrameId;
}

export interface EquipmentProgress {
  version: 1;
  architecture?: ArchitectureResearch;
  research?: { targetPrice: 52 | 57; protectRare: boolean; renewalBase?: { styles: number; mastery: number } };
  /** Explicit research-only lifetime ownership of discovered rare profiles. */
  rareArchive?: { restored: FrameId[] };
  /** Research-only lossless storage and optional bounded single-tour renewal. */
  caseLedger?: { version: 1; eliteBase?: { styles: number; mastery: number } };
  frameResearch?: 'equal-career-tuning';
  points: number;
  tradedPoints: number;
  purchases: number;
  revision: number;
  equipped: FrameId;
  owned: FrameId[];
  discovered: FrameId[];
  newItems: FrameId[];
  cases: EquipmentCase[];
}

/** Map existing owned gear once. Legacy cosmetic receipts, Cash and drafts stay intact. */
export function initializeEquipment(s: DeltaState, prizes: readonly FramePrize[] = []): DeltaState {
  if (s.equipment) return s;
  const { clubFrame, ...base } = s;
  const frames = new Set<FrameId>(['borrowed', ...prizes.map(prize => prize.item)]);
  if (s.workshop?.placement !== undefined) frames.add('placement');
  if (s.workshop?.overhead !== undefined) frames.add('overhead');
  if (clubFrame) frames.add(clubFrame);
  const equipped = clubFrame ?? s.workshop?.active;
  const owned = [...frames];
  return { ...base, equipment: {
    version: 1, points: 0, tradedPoints: 0, purchases: 0, revision: 0,
    equipped: equipped && equipped !== 'original' ? equipped : 'borrowed',
    owned, discovered: owned, newItems: [], cases: [],
  } };
}

export const RENEWAL_TRIAL_CAP = 3;
export const SINGLE_ELITE_TRIAL_CAP = 12;
export const PACKED_CASE_LIMIT = 1024;
const singleAwards = (e: EquipmentProgress) => e.cases.filter(c => c.id.startsWith('milestone:single-elite:')).length;
const caseLimit = (e: EquipmentProgress) => e.caseLedger ? PACKED_CASE_LIMIT : 64;
const renewalAwards = (e: EquipmentProgress) => e.cases.filter(c => c.id.startsWith("milestone:renewal:")).length;
// Preserve space for unearned original sporting entitlements and optional trial awards.
const reserveSlots = (e: EquipmentProgress) =>
  Math.max(0, 24 - e.cases.filter(c => c.seq !== undefined && !c.id.startsWith('milestone:renewal:') && !c.id.startsWith('milestone:single-elite:')).length) +
  (e.research?.renewalBase ? RENEWAL_TRIAL_CAP - renewalAwards(e) : 0) +
  (e.caseLedger?.eliteBase ? SINGLE_ELITE_TRIAL_CAP - singleAwards(e) : 0);
const hasPurchaseSlot = (e: EquipmentProgress) => e.cases.length < caseLimit(e) - reserveSlots(e);

const addUnique = <T>(entries: T[], value: T): T[] => entries.includes(value) ? entries : [...entries, value];
const update = (s: DeltaState, current: EquipmentProgress, patch: Partial<EquipmentProgress>): DeltaState =>
  ({ ...s, equipment: { ...current, ...patch, revision: current.revision + 1 } });

function awardCase(before: DeltaState, after: DeltaState): EquipmentCase | undefined {
  const last = after.last!;
  const seq = after.matchSeq;
  if (before.world && before.tour?.active?.elite && !after.tour?.active) {
    const format = before.tour.active.format;
    const completed = after.tour?.eliteCompleted?.[format] ?? 0;
    if (completed === (before.tour.eliteCompleted?.[format] ?? 0) + 1) {
      const equipment = before.equipment!;
      if (equipment.cases.filter(c => c.id.startsWith('milestone:elite:')).length < ELITE_CASE_CAP) {
        return { id: 'milestone:elite:' + format + ':' + completed, pool: 'title-1', seq };
      }
      if (equipment.caseLedger?.eliteBase && singleAwards(equipment) < SINGLE_ELITE_TRIAL_CAP) {
        return { id: 'milestone:single-elite:' + format + ':' + completed, pool: 'title-1', seq };
      }
      const base = equipment.research?.renewalBase;
      const awards = renewalAwards(equipment);
      if (base && awards < RENEWAL_TRIAL_CAP && Math.min(
          (after.tour?.eliteCompleted?.styles ?? 0) - base.styles,
          (after.tour?.eliteCompleted?.mastery ?? 0) - base.mastery) > awards) {
        return { id: 'milestone:renewal:' + (awards + 1), pool: 'title-1', seq };
      }
    }
  }
  if (last.advanced) return { id: 'milestone:title:' + after.cleared, pool: after.cleared === 1 ? 'circuit-1' : 'title-1', seq };
  if (last.arenaEvent && !last.arenaElite && !before.arenaMedals?.includes(last.arenaEvent)) {
    return { id: 'milestone:cup:' + last.arenaEvent, pool: 'title-1', seq };
  }
  if (last.champion || before.cleared >= 4) return;
  const pool = before.cleared < 2 ? 'club-1' : 'circuit-1';
  if (!before.wins) return { id: 'milestone:first-win', pool, seq };
  // Only the wins that qualify a pair for a title shot. No clock resets, weak-venue
  // choice, or farming after passing the sporting qualification.
  if (after.localWins <= 2) return { id: 'win:' + before.cleared + ':' + after.localWins, pool, seq };
}

/** Included in the same save as the recorded match, purse, XP and sporting progress. */
export function attachEquipmentReward(before: DeltaState, after: DeltaState): DeltaState {
  const current = before.equipment;
  if (!current || after.matchSeq !== before.matchSeq + 1 || after.draft ||
      after.last?.match.winner !== 'player_pair' ||
      after.last.match.seed !== before.athlete.createdAtMs + ':delta:' + after.matchSeq) return after;
  const entitlement = awardCase(before, after);
  if (!entitlement || current.cases.some(entry => entry.id === entitlement.id)) return after;
  return update(after, current, { cases: [...current.cases, entitlement] });
}

export function drawFrame(seed: number, entitlement: EquipmentCase): FrameId {
  if (entitlement.target !== undefined) return entitlement.target;
  let draw = new Mulberry32Rng(seed + ':equipment-v1:' + entitlement.id).nextInt(0, 100);
  for (const [item, weight] of CASE_POOLS[entitlement.pool]) {
    if (draw < weight) return item;
    draw -= weight;
  }
  throw new Error('Equipment pool weights must total 100');
}

export function openEquipmentCase(s: DeltaState, id: string): DeltaState {
  const current = s.equipment;
  const entry = current?.cases.find(candidate => candidate.id === id);
  if (!current || !entry || entry.receipt) return s;
  const item = drawFrame(s.athlete.createdAtMs, entry);
  const duplicate = current.owned.includes(item);
  const points = duplicate ? FRAMES[item].value : 0;
  return update(s, current, {
    points: current.points + points,
    cases: current.cases.map(candidate => candidate.id === id ? { ...entry, receipt: { item, points } } : candidate),
    owned: addUnique(current.owned, item),
    discovered: addUnique(current.discovered, item),
    newItems: duplicate ? current.newItems : addUnique(current.newItems, item),
  });
}

export const availablePool = (s: DeltaState): PoolId => s.cleared < 2 ? 'club-1' : 'circuit-1';

export function buyPointCase(s: DeltaState, revision: number, pool: PoolId): DeltaState {
  const current = s.equipment;
  if (!current || current.revision !== revision || current.points < CASE_POINT_PRICE || availablePool(s) !== pool) return s;
  if ((current.research || current.caseLedger) && !hasPurchaseSlot(current)) return s;
  const purchases = current.purchases + 1;
  const id = 'pp:' + purchases;
  // Reserve the case and resolve it in the same transition. A stale purchase cannot debit again.
  return openEquipmentCase({ ...s, equipment: { ...current, purchases, points: current.points - CASE_POINT_PRICE,
    cases: [...current.cases, { id, pool }] } }, id);
}

/** Explicit experimental opt-in; no runtime caller or migration enables it. */
export function enableTargetResearch(s: DeltaState, targetPrice: 52 | 57, protectRare = false): DeltaState {
  const current = s.equipment;
  if (!current || current.research || s.draft || (targetPrice !== 52 && targetPrice !== 57) ||
      typeof protectRare !== 'boolean' || current.cases.length > caseLimit(current) - reserveSlots(current)) return s;
  return update(s, current, { research: { targetPrice, protectRare } });
}

/** Bounded trial, starts after existing cap; no retroactive rewards or clock reset. */
export function enableRenewalResearch(s: DeltaState): DeltaState {
  const e = s.equipment;
  if (!e?.research || e.research.renewalBase || e.caseLedger?.eliteBase || s.draft || e.cases.length > caseLimit(e) - RENEWAL_TRIAL_CAP ||
      e.cases.filter(c => c.id.startsWith('milestone:elite:')).length !== ELITE_CASE_CAP ||
      !s.tour?.eliteCompleted) return s;
  return update(s, e, { research: { ...e.research, renewalBase: {...s.tour.eliteCompleted} } });
}

/** No default caller. The full runtime receipt history remains available. */
export function enablePackedLedgerResearch(s: DeltaState): DeltaState {
  const e=s.equipment;
  if (!e || e.caseLedger || s.draft || !s.world?.functional || !validEquipment(s)) return s;
  return update(s,e,{caseLedger:{version:1}});
}

/** One case for each completed Elite circuit after the old cap; finite trial only. */
export function enableSingleEliteResearch(s: DeltaState): DeltaState {
  const e=s.equipment;
  if (!e?.caseLedger || e.caseLedger.eliteBase || e.research?.renewalBase || s.draft || s.tour?.active ||
      e.cases.length > caseLimit(e) - SINGLE_ELITE_TRIAL_CAP ||
      e.cases.filter(c=>c.id.startsWith('milestone:elite:')).length !== ELITE_CASE_CAP ||
      !s.tour?.eliteCompleted) return s;
  return update(s,e,{caseLedger:{version:1,eliteBase:{...s.tour.eliteCompleted}}});
}

/** Known-model earned PP purchase, atomic and stale-revision safe. */
export function buyKnownTarget(s: DeltaState, item: FrameId, revision: number): DeltaState {
  const e = s.equipment;
  if (!e?.research || s.draft || s.cleared < 2 || e.revision !== revision ||
      !isFrame(item) || FRAMES[item].rarity !== 'rare' || e.owned.includes(item) ||
      e.points < e.research.targetPrice || !hasPurchaseSlot(e)) return s;
  const purchases = e.purchases + 1;
  const entry: EquipmentCase = { id: 'pp:' + purchases, pool: 'circuit-1', target: item };
  return openEquipmentCase({ ...s, equipment: { ...e, purchases,
    points: e.points - e.research.targetPrice, cases: [...e.cases, entry] } }, entry.id);
}

/**
 * Research-only opt-in. Historical rare trade proceeds stay spent/earned as recorded.
 * Reconcile missing discovered rares once, then prohibit their future trade-in.
 * No new PP, Cash, case entitlement or receipt. No automatic migration.
 */
export function enableRareArchiveResearch(s: DeltaState): DeltaState {
  const e = s.equipment;
  if (!e || e.rareArchive || s.draft || !validEquipment(s)) return s;
  const restored = e.discovered.filter(id => FRAMES[id].rarity === 'rare' && !e.owned.includes(id));
  if (restored.reduce((sum,id) => sum + FRAMES[id].value,0) > e.tradedPoints) return s;
  return update(s,e,{rareArchive:{restored},owned:[...e.owned,...restored],
    newItems:[...e.newItems,...restored]});
}

export function equipFrame(s: DeltaState, item: FrameId): DeltaState {
  const current = s.equipment;
  if (!current || s.draft || current.equipped === item || !current.owned.includes(item)) return s;
  return update(s, current, { equipped: item, newItems: current.newItems.filter(id => id !== item) });
}

export function acknowledgeFrame(s: DeltaState, item: FrameId): DeltaState {
  const current = s.equipment;
  if (!current?.newItems.includes(item)) return s;
  return update(s, current, { newItems: current.newItems.filter(id => id !== item) });
}

export function tradeValue(s: DeltaState, item: FrameId): number {
  const current = s.equipment;
  if (!current || s.draft || current.equipped === item || current.owned.length < 2 || !current.owned.includes(item)) return 0;
  if (investedFrame(s,item)) return 0;
  if ((current.research?.protectRare || current.rareArchive) && FRAMES[item].rarity === 'rare') return 0;
  return FRAMES[item].value;
}

export function tradeFrame(s: DeltaState, item: FrameId, revision: number): DeltaState {
  const current = s.equipment;
  const value = tradeValue(s, item);
  if (!current || current.revision !== revision || !value) return s;
  return update(s, current, { points: current.points + value, tradedPoints: current.tradedPoints + value,
    owned: current.owned.filter(id => id !== item), newItems: current.newItems.filter(id => id !== item) });
}

export function buyBasicFrame(s: DeltaState): DeltaState {
  const current = s.equipment;
  if (!current || s.draft || current.owned.includes('sparrow')) return s;
  const seq = s.txSeq + 1;
  const debit = debitCash(s.athlete.economy, BASIC_CASH_CENTS, 'delta:' + seq + ':basic-frame');
  if (!debit.applied) return s;
  return update({ ...s, txSeq: seq, athlete: { ...s.athlete, economy: debit.ledger } }, current, {
    owned: [...current.owned, 'sparrow'], discovered: addUnique(current.discovered, 'sparrow'),
    newItems: addUnique(current.newItems, 'sparrow'),
  });
}

/** Test removing the historical tuning penalty for non-imported rare profiles. */
export function enableFrameTuningResearch(s: DeltaState): DeltaState {
  const e=s.equipment;
  if (!e || e.frameResearch || s.draft || !s.world?.functional) return s;
  return update(s,e,{frameResearch:'equal-career-tuning'});
}

export function frameProfile(s: DeltaState, item: FrameId): { axes: PrimaryAxes; tuning: number } {
  const base = FRAMES[item].axes;
  // Only imported PR40 Academy tuning carries a historical per-frame multiplier.
  if (item !== 'placement' && item !== 'overhead') return { axes: base, tuning: 1 };
  const imported=s.workshop?.[item];
  const boost = 1 + (imported ?? 0) / 12;
  const tuning=s.equipment?.frameResearch==='equal-career-tuning' && imported===undefined ? 1 : 0.8;
  return { axes: { power: base.power * boost, agility: base.agility * boost, control: base.control * boost }, tuning };
}

const isCount = (value: unknown): value is number => Number.isSafeInteger(value) && Number(value) >= 0;
const validFrameList = (list: unknown): list is FrameId[] =>
  Array.isArray(list) && list.every(isFrame) && new Set(list).size === list.length;

export function validEquipment(s: DeltaState): boolean {
  const e = s.equipment;
  if (!e || e.version !== 1 || s.clubFrame !== undefined ||
      ![e.points, e.tradedPoints, e.purchases, e.revision].every(isCount) ||
      !validFrameList(e.discovered) || !validFrameList(e.owned) || !validFrameList(e.newItems) ||
      !e.owned.includes('borrowed') || !e.owned.includes(e.equipped) ||
      !e.owned.every(id => e.discovered.includes(id)) || !e.newItems.every(id => e.owned.includes(id)) ||
      !Array.isArray(e.cases) || e.cases.length > caseLimit(e)) return false;

  if (!validArchitecture(s)) return false;
  if (e.frameResearch !== undefined && (e.frameResearch !== 'equal-career-tuning' || !s.world?.functional)) return false;
  if (e.caseLedger !== undefined && (!e.caseLedger || e.caseLedger.version !== 1 || !s.world?.functional)) return false;
  const singleBase=e.caseLedger?.eliteBase;
  const singleCounts=singleBase?{...singleBase}:{styles:0,mastery:0};
  let singles=0;
  if (singleBase && (e.research?.renewalBase || !s.tour?.eliteCompleted ||
      ![singleBase.styles,singleBase.mastery].every(isCount) ||
      singleBase.styles > s.tour.eliteCompleted.styles || singleBase.mastery > s.tour.eliteCompleted.mastery ||
      e.cases.filter(c=>c.id.startsWith('milestone:elite:')).length !== ELITE_CASE_CAP)) return false;
  if (e.rareArchive !== undefined && (!e.rareArchive ||
      !validFrameList(e.rareArchive.restored) ||
      e.rareArchive.restored.some(id => FRAMES[id].rarity !== 'rare' || !e.discovered.includes(id)) ||
      e.discovered.some(id => FRAMES[id].rarity === 'rare' && !e.owned.includes(id)) ||
      e.rareArchive.restored.reduce((sum,id) => sum + FRAMES[id].value,0) > e.tradedPoints)) return false;
  if (e.research !== undefined && (!e.research || ![52, 57].includes(e.research.targetPrice) ||
      typeof e.research.protectRare !== 'boolean')) return false;
  const ids = new Set<string>();
  let latestSeq = 0;
  let purchases = 0;
  let duplicatePoints = 0;
  let pointSpend = e.architecture ? architectureSpend(e.architecture).pp : 0;
  let renewed = 0;
  const renewalBase = e.research?.renewalBase;
  if (renewalBase && (!s.tour?.eliteCompleted || ![renewalBase.styles,renewalBase.mastery].every(isCount) ||
      renewalBase.styles > s.tour.eliteCompleted.styles || renewalBase.mastery > s.tour.eliteCompleted.mastery ||
      e.cases.filter(c => c.id.startsWith('milestone:elite:')).length !== ELITE_CASE_CAP)) return false;
  for (const entry of e.cases) {
    if (!entry || typeof entry.id !== 'string' || ids.has(entry.id) || !Object.hasOwn(CASE_POOLS, entry.pool)) return false;
    ids.add(entry.id);
    const [source, kind, tierOrEvent] = entry.id.split(':');
    if (source === 'pp') {
      if (entry.id !== 'pp:' + ++purchases || entry.seq !== undefined || !entry.receipt || entry.pool === 'title-1') return false;
      if (entry.target !== undefined) {
        if (!e.research || s.cleared < 2 || entry.pool !== 'circuit-1' || !isFrame(entry.target) ||
            FRAMES[entry.target].rarity !== 'rare' || entry.receipt.points !== 0) return false;
        pointSpend += e.research.targetPrice;
      } else pointSpend += CASE_POINT_PRICE;
    } else {
      if (entry.target !== undefined) return false;
      if (!isCount(entry.seq) || entry.seq <= latestSeq || entry.seq > s.matchSeq) return false;
      latestSeq = entry.seq;
      if (source === 'win') {
        const tier = Number(kind);
        if (!/^(win:[0-3]:[12])$/.test(entry.id) || tier > s.cleared ||
            entry.pool !== (tier < 2 ? 'club-1' : 'circuit-1')) return false;
      } else if (entry.id === 'milestone:first-win') {
        if (!s.wins || entry.pool !== 'club-1') return false;
      } else if (kind === 'elite') {
        const [,,, index] = entry.id.split(':');
        if (!s.world || !/^milestone:elite:(styles|mastery):[1-9][0-9]*$/.test(entry.id) ||
            Number(index) > (s.tour?.eliteCompleted?.[tierOrEvent as 'styles' | 'mastery'] ?? 0) ||
            entry.pool !== 'title-1' || [...ids].filter(id => id.startsWith('milestone:elite:')).length > ELITE_CASE_CAP) return false;
      } else if (kind === 'single-elite') {
        if (!singleBase || !s.tour?.eliteCompleted || ++singles > SINGLE_ELITE_TRIAL_CAP ||
            (tierOrEvent !== 'styles' && tierOrEvent !== 'mastery') ||
            entry.pool !== 'title-1' ||
            entry.id !== 'milestone:single-elite:' + tierOrEvent + ':' + ++singleCounts[tierOrEvent] ||
            singleCounts[tierOrEvent] > s.tour.eliteCompleted[tierOrEvent]) return false;
      } else if (kind === 'renewal') {
        if (!renewalBase || entry.id !== 'milestone:renewal:' + ++renewed || renewed > RENEWAL_TRIAL_CAP ||
            entry.pool !== 'title-1' || !s.tour?.eliteCompleted ||
            renewed > Math.min(s.tour.eliteCompleted.styles - renewalBase.styles,
              s.tour.eliteCompleted.mastery - renewalBase.mastery)) return false;
      } else if (kind === 'title') {
        if (!/^milestone:title:[1-4]$/.test(entry.id) || Number(tierOrEvent) > s.cleared ||
            entry.pool !== (tierOrEvent === '1' ? 'circuit-1' : 'title-1')) return false;
      } else if (!/^milestone:cup:(glass|overhead|precision)$/.test(entry.id) ||
          !s.arenaMedals?.some(event => event === tierOrEvent) || entry.pool !== 'title-1') return false;
    }
    if (entry.receipt !== undefined) {
      const { item, points } = entry.receipt;
      if (item !== drawFrame(s.athlete.createdAtMs, entry) || !e.discovered.includes(item) ||
          (points !== 0 && points !== FRAMES[item].value)) return false;
      duplicatePoints += points;
    }
  }
  const maxTraded = e.discovered.reduce((total, item) => total + FRAMES[item].value, 0) +
    e.cases.reduce((total, entry) => total + (entry.receipt?.points === 0 ? FRAMES[entry.receipt.item].value : 0), 0);
  return (!singleBase || singles === Math.min(SINGLE_ELITE_TRIAL_CAP,
    s.tour!.eliteCompleted!.styles-singleBase.styles+s.tour!.eliteCompleted!.mastery-singleBase.mastery)) &&
    (!(e.research || e.caseLedger) || e.cases.length <= caseLimit(e) - reserveSlots(e)) &&
    purchases === e.purchases && e.tradedPoints <= maxTraded &&
    e.points === duplicatePoints + e.tradedPoints - pointSpend;
}
