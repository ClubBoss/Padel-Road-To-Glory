/**
 * W19 Delta experiment. Pure transitions; never imports storage or the game store.
 * Match achievements only enter through an explicitly initiated canonical simulation.
 */
import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { creditCash, debitCash, MAX_SAFE_LEDGER_CENTS } from '../../core/economy/ledger';
import { createInitialAthleteState } from '../../core/engine';
import { simulatePracticeMatch, type PracticeMatch } from '../../core/match/practiceMatch';
import type { MatchPlan } from '../../core/match/rallyTrace';
import type { AthleteState, BackgroundId, PrimaryAxes, PrimaryAxisId } from '../../core/types';
import { recordPairProgress } from '../../core/world/pairHistory';
import { FRONTIERS } from '../w181/idleBattlerEngine';

export const DELTA_CAP_MS = 8 * 60 * 60 * 1000;
export const DELTA_AXES = ['power', 'agility', 'control'] as const;
const HOUR = 3600000;
const XP_CAP = 1000000;
const RATES = [0, 600, 1200, 2400, 4200, 6000] as const;
const PERKS = { power: 'perk_net_poach', agility: 'perk_glass_retriever', control: 'perk_precision_lob' } as const;
export const PERK_NAMES = { power: 'Net Poach Timing', agility: 'Double-Glass Rescue', control: 'Precision Lob' } as const;
export interface DeltaReceipt {
  match: PracticeMatch;
  rivalAxes: PrimaryAxes;
  athleteAxes: PrimaryAxes;
  champion: boolean;
  cashCents: number;
  xp: number;
  advanced: boolean;
}
export interface DeltaState {
  version: 1;
  athlete: AthleteState;
  clockMs: number;
  txSeq: number;
  matchSeq: number;
  wins: number;
  localWins: number;
  cleared: number;
  titles: number;
  bankCents: number;
  incomeRemainder: number;
  xp: number;
  gearLevel: number;
  pending: { level: number; costCents: number; remainingMs: number } | null;
  housing: number;
  study: { remainingMs: number; xp: number; paused: boolean } | null;
  learned: PrimaryAxisId[];
  equipped: PrimaryAxisId | null;
  seenChapters: number;
  last: DeltaReceipt | null;
}
export function createDelta(now: number, background: BackgroundId = 'cafe_runner'): DeltaState {
  const athlete = createInitialAthleteState(background, now, 'Alex');
  return {
    version: 1, athlete: { ...athlete, careerStarted: true }, clockMs: now,
    txSeq: 0, matchSeq: 0, wins: 0, localWins: 0, cleared: 0, titles: 0,
    bankCents: 0, incomeRemainder: 0, xp: 20, gearLevel: 0, pending: null,
    housing: 0, study: null, learned: [], equipped: null, seenChapters: 0, last: null,
  };
}
export function deltaFrontier(s: DeltaState) {
  return FRONTIERS[Math.min(s.cleared, FRONTIERS.length - 1)]!;
}
export function deltaRival(s: DeltaState, champion: boolean) {
  const f = deltaFrontier(s);
  return champion ? f.champion : f.ordinaryRivals[s.matchSeq % f.ordinaryRivals.length]!;
}
export function incomeRate(s: DeltaState): number {
  return RATES[s.wins === 0 ? 0 : Math.min(5, s.cleared + 1)]!;
}
export function incomeCapacity(s: DeltaState): number { return incomeRate(s) * 8; }
export function gearLimit(s: DeltaState): number { return 15 + 10 * s.cleared; }
export function gearCost(level: number): number {
  return 500 + 180 * level + 35 * level * level;
}
export function gearClass(level: number): string {
  if (level < 5) return 'Borrowed frame';
  if (level < 15) return 'Club custom';
  if (level < 25) return 'Circuit carbon';
  if (level < 35) return 'Tour edition';
  return 'Signature workshop';
}
export function gearBonus(level: number): PrimaryAxes {
  return { power: level * 0.06, agility: level * 0.04, control: level * 0.08 };
}
export function effectiveAxes(s: DeltaState): PrimaryAxes {
  const bonus = gearBonus(s.gearLevel);
  return { power: s.athlete.axes.power + bonus.power, agility: s.athlete.axes.agility + bonus.agility,
    control: s.athlete.axes.control + bonus.control };
}
function installGear(s: DeltaState, level: number): DeltaState {
  if (level < 5) return { ...s, gearLevel: level };
  const racket = 'racket_balanced_hybrid';
  return { ...s, gearLevel: level, athlete: { ...s.athlete,
    ownedItemIds: [...new Set([...s.athlete.ownedItemIds, racket])],
    equippedItems: { ...s.athlete.equippedItems, racket },
  } };
}
function changeCash(s: DeltaState, amount: number, reason: string, debit: boolean): DeltaState {
  const seq = s.txSeq + 1;
  const id = 'delta:' + seq + ':' + reason;
  const result = debit ? debitCash(s.athlete.economy, amount, id) : creditCash(s.athlete.economy, amount, id);
  if (!result.applied) return s;
  return { ...s, txSeq: seq, athlete: { ...s.athlete, economy: result.ledger } };
}
/** Clock high-water mark; excess elapsed time is discarded, not banked for reloads.
 * Local-first time is not trusted against deliberate forward clock edits.
 */
export function advanceDelta(s: DeltaState, now: number): DeltaState {
  if (!Number.isSafeInteger(now) || now <= s.clockMs) return s;
  const elapsed = Math.min(DELTA_CAP_MS, now - s.clockMs);
  const raw = incomeRate(s) * elapsed + s.incomeRemainder;
  const room = Math.max(0, incomeCapacity(s) - s.bankCents);
  const gained = Math.min(room, Math.floor(raw / HOUR));
  let next: DeltaState = { ...s, clockMs: now, bankCents: s.bankCents + gained,
    incomeRemainder: gained >= room ? 0 : raw % HOUR };
  if (s.pending) {
    const remainingMs = Math.max(0, s.pending.remainingMs - elapsed);
    next = remainingMs === 0 ? { ...installGear(next, s.pending.level), pending: null }
      : { ...next, pending: { ...s.pending, remainingMs } };
  }
  if (s.study && !s.study.paused) {
    const remainingMs = Math.max(0, s.study.remainingMs - elapsed);
    next = remainingMs === 0 ? { ...next, xp: Math.min(XP_CAP, next.xp + s.study.xp), study: null }
      : { ...next, study: { ...s.study, remainingMs } };
  }
  return next;
}
export function collectDelta(s: DeltaState): DeltaState {
  const amount = Math.min(s.bankCents, MAX_SAFE_LEDGER_CENTS - s.athlete.economy.cashCents);
  if (amount <= 0) return s;
  const paid = changeCash(s, amount, 'contract', false);
  return paid === s ? s : { ...paid, bankCents: s.bankCents - amount };
}
/** Buys as many steps as requested and affordable, stopping at the next delivery. */
export function buyDeltaGear(s: DeltaState, count: number): DeltaState {
  if (s.pending || !Number.isSafeInteger(count) || count <= 0) return s;
  let level = s.gearLevel;
  let total = 0;
  let pending: DeltaState['pending'] = null;
  while (level < gearLimit(s) && level - s.gearLevel < count) {
    const cost = gearCost(level);
    if (total + cost > s.athlete.economy.cashCents) break;
    total += cost;
    level += 1;
    if (level % 10 === 5) {
      pending = { level, costCents: cost, remainingMs: level === 5 ? 10000 : 30000 };
      break;
    }
  }
  if (total === 0) return s;
  const paid = changeCash(s, total, 'workshop', true);
  if (paid === s) return s;
  return { ...installGear(paid, pending ? level - 1 : level), pending };
}
export function cancelDeltaGear(s: DeltaState): DeltaState {
  if (!s.pending || s.athlete.economy.cashCents + s.pending.costCents > MAX_SAFE_LEDGER_CENTS) return s;
  const refunded = changeCash(s, s.pending.costCents, 'cancel-workshop', false);
  return refunded === s ? s : { ...refunded, pending: null };
}
export function housingCost(s: DeltaState): number { return [2500, 7000, 18000][s.housing] ?? 0; }
export function improveDeltaHome(s: DeltaState): DeltaState {
  const cost = housingCost(s);
  if (!cost) return s;
  const paid = changeCash(s, cost, 'home', true);
  return paid === s ? s : { ...paid, housing: s.housing + 1 };
}
export function startDeltaStudy(s: DeltaState): DeltaState {
  if (s.study) return s;
  return { ...s, study: { remainingMs: 30000 + 30000 * s.cleared, xp: 12 + 4 * s.housing + 4 * s.cleared, paused: false } };
}
export function pauseDeltaStudy(s: DeltaState): DeltaState {
  return s.study ? { ...s, study: { ...s.study, paused: !s.study.paused } } : s;
}
export function cancelDeltaStudy(s: DeltaState): DeltaState { return { ...s, study: null }; }
export function axisCost(s: DeltaState, axis: PrimaryAxisId): number { return 10 + 5 * s.athlete.axes[axis]; }
export function improveDeltaAxis(s: DeltaState, axis: PrimaryAxisId): DeltaState {
  const cost = axisCost(s, axis);
  if (s.xp < cost || s.athlete.axes[axis] >= 30) return s;
  return { ...s, xp: s.xp - cost, athlete: { ...s.athlete, axes: { ...s.athlete.axes, [axis]: s.athlete.axes[axis] + 1 } } };
}
export function chooseDeltaPerk(s: DeltaState, axis: PrimaryAxisId): DeltaState {
  if (!s.cleared || s.athlete.axes[axis] < (axis === 'control' ? 6 : 5)) return s;
  if (s.learned.includes(axis)) return { ...s, equipped: axis };
  if (s.xp < 30) return s;
  return { ...s, xp: s.xp - 30, learned: [...s.learned, axis], equipped: axis };
}
export function switchDeltaPartner(s: DeltaState, id: string): DeltaState {
  if (!s.cleared || !PARTNERS_CATALOG[id]) return s;
  return { ...s, athlete: { ...s.athlete, selectedPartnerId: id } };
}
export function deltaChapterCount(s: DeltaState): number {
  return 1 + (s.wins > 0 ? 1 : 0) + (s.cleared > 0 ? 1 : 0);
}
export const DELTA_CHAPTERS = [
  { title: 'The borrowed racket', text: 'Elena hands you a scratched club racket. Its old owner never returned for the final. Put your own story on its grip.' },
  { title: 'Someone noticed', text: 'The club board saw your first win. They offer a development stipend. Elena says this is your first step, not your destination.' },
  { title: 'The missing partner', text: 'After your first title, Elena opens the old doubles photo. Your next partner might know why the pair split. Meet the other players and learn a signature technique.' },
] as const;
export function dismissDeltaChapter(s: DeltaState): DeltaState {
  return { ...s, seenChapters: Math.min(deltaChapterCount(s), s.seenChapters + 1) };
}
export function canPlayChampion(s: DeltaState): boolean { return s.localWins >= 2; }
/** One deliberate set. The result and all settlement are committed in one state transition.
 * Film review is nonphysical; it may run during a match. No automatic match entry point.
 */
export function playDeltaMatch(s: DeltaState, champion: boolean, plan: MatchPlan, tactic?: MatchPlan): DeltaState {
  if (champion && !canPlayChampion(s)) return s;
  const f = deltaFrontier(s);
  const rival = deltaRival(s, champion);
  const axes = effectiveAxes(s);
  const perk = s.equipped ? PERKS[s.equipped] : undefined;
  const athlete: AthleteState = { ...s.athlete, axes,
    readiness: { energy: 80, nutrition: 80, morale: 80, fatigue: 0 },
    loadout: perk ? { ...s.athlete.loadout, equippedPerkIds: [perk] } : s.athlete.loadout,
    perkMastery: perk ? { ...s.athlete.perkMastery, [perk]: { level: 1, xp: 0 } } : s.athlete.perkMastery };
  const match = simulatePracticeMatch(athlete, s.athlete.createdAtMs + ':delta:' + (s.matchSeq + 1), rival, plan, tactic);
  const won = match.winner === 'player_pair';
  const cashCents = champion ? (won ? f.championWinCents : f.championLossCents) : (won ? f.ordinaryWinCents : f.ordinaryLossCents);
  const xp = champion ? (won ? 45 : 20) : (won ? 24 : 12);
  const paid = changeCash(s, cashCents, 'match', false);
  const partnerId = s.athlete.selectedPartnerId;
  const chemistry = s.athlete.partnerChemistry[partnerId] ?? PARTNERS_CATALOG[partnerId]!.baseChemistry;
  const advanced = champion && won && s.cleared < FRONTIERS.length;
  return { ...paid, matchSeq: s.matchSeq + 1, wins: s.wins + Number(won),
    localWins: champion && won ? 0 : s.localWins + Number(!champion && won),
    cleared: s.cleared + Number(advanced), titles: s.titles + Number(champion && won),
    xp: Math.min(XP_CAP, s.xp + xp),
    athlete: { ...paid.athlete, partnerChemistry: { ...paid.athlete.partnerChemistry, [partnerId]: Math.min(100, chemistry + (champion ? 4 : 2)) },
      story: recordPairProgress(paid.athlete.story, partnerId, 'match', won) },
    last: { match, rivalAxes: { ...rival.axes }, athleteAxes: axes, champion, cashCents, xp, advanced },
  };
}
