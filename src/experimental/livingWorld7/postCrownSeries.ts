import type { MatchPlan } from '../../core/match/rallyTrace';
import { objectivePreference, resetObjectiveIfCurrent, type ObjectiveRead, type ObjectiveWrite } from './objectivePreference';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { DELTA_PLANS, lockDeltaTactic, prepareDeltaMatch, settleDeltaMatch, type DeltaState } from '../w19/deltaEngine';

/** Use the ordinary post-Crown roster itself, not the Cup/Elite catalog. */
export const CROWN_SERIES_RIVALS = FRONTIERS.at(-1)!.ordinaryRivals.map(rival=>rival.name);
type Round = Readonly<{ rival:string; seq:number; gamesFor:number; gamesAgainst:number; won:boolean }>;
type Entry = Readonly<{ id:number; startSeq:number; first:string; rounds:readonly Round[] }>;
export type CrownSeries = Readonly<{version:1; career:number; active?:Entry; latest?:Entry}>;

export function crownSeriesEnabled(path:string, search:string) {
  const q=new URLSearchParams(search);
  return path === '/playtest' && q.getAll('clubSeries1').length === 1 && q.get('clubSeries1') === '1' &&
    !['offline','localoffline','entry','proof','seed','savekey','mode'].some(key=>q.has(key));
}

function established(state:DeltaState) {
  return CROWN_SERIES_RIVALS.length === 2 && state.cleared === FRONTIERS.length &&
    state.archive?.mode === 'sport-stable' && state.world?.functional && state.sportResearch !== 'durable-arena';
}
export function canUseCrownSeries(state:DeltaState) {
  return Boolean(established(state) && !state.draft && !state.tour?.active && !state.trialPartner);
}
const others = (first:string) => CROWN_SERIES_RIVALS.find(rival=>rival!==first);
export function nextCrownSeriesPair(book?:CrownSeries) {
  const entry=book?.active;
  return entry ? entry.rounds.length === 0 ? entry.first : entry.rounds.length === 1 ? others(entry.first) : undefined : undefined;
}

export type CrownSeriesPreparation = Readonly<{ career:number; id:number; seq:number; rival:string; plan:MatchPlan }>;

/** Only the same untouched round may reclaim its reviewed plan. */
export function crownSeriesPreparation(state:DeltaState, book:CrownSeries | undefined, plan:MatchPlan):CrownSeriesPreparation | undefined {
  const rival=nextCrownSeriesPair(book);
  if (!canUseCrownSeries(state) || !book?.active || book.career !== state.athlete.createdAtMs ||
      !rival || !DELTA_PLANS.includes(plan)) return;
  return {career:book.career,id:book.active.id,seq:state.matchSeq,rival,plan};
}

export function currentCrownSeriesPreparation(state:DeltaState, book:CrownSeries | undefined,
  saved:CrownSeriesPreparation | undefined):CrownSeriesPreparation | undefined {
  if (!saved) return;
  const current=crownSeriesPreparation(state,book,saved.plan);
  return current && current.career === saved.career && current.id === saved.id &&
    current.seq === saved.seq && current.rival === saved.rival ? current : undefined;
}

export function startCrownSeries(state:DeltaState, book:CrownSeries | undefined, first:string, id:number):CrownSeries | undefined {
  if (!canUseCrownSeries(state) || book?.active || !CROWN_SERIES_RIVALS.includes(first) || !Number.isSafeInteger(id) || id < 1) return;
  return {version:1,career:state.athlete.createdAtMs,...(book?.latest ? {latest:book.latest} : {}),
    active:{id,startSeq:state.matchSeq,first,rounds:[]}};
}
export function cancelCrownSeries(state:DeltaState, book:CrownSeries | undefined, id:number):CrownSeries | undefined {
  if (!canUseCrownSeries(state) || !book?.active || book.career !== state.athlete.createdAtMs || book.active.id !== id) return;
  return {version:1,career:book.career,...(book.latest ? {latest:book.latest} : {})};
}

function receipt(delta:DeltaState,rival:string): Round | undefined {
  const r=delta.last;
  if (!r || r.champion || r.arenaEvent || r.arenaElite || r.advanced || r.match.opponentName !== rival ||
      r.match.seed !== `${delta.athlete.createdAtMs}:delta:${delta.matchSeq}`) return;
  const {gamesPlayer:gamesFor,gamesOpponent:gamesAgainst}=r.match.finalScore;
  return {rival,seq:delta.matchSeq,gamesFor,gamesAgainst,won:r.match.winner === 'player_pair'};
}

/** Existing canonical ordinary Quick only; settle and record in the caller's same CAS write. */
export function playCrownSeriesRound(state:DeltaState, book:CrownSeries | undefined, id:number, rival:string, plan:MatchPlan): {delta:DeltaState;book:CrownSeries} | undefined {
  if (!canUseCrownSeries(state) || !book?.active || book.career !== state.athlete.createdAtMs ||
      book.active.id !== id || rival !== nextCrownSeriesPair(book) || !DELTA_PLANS.includes(plan)) return;
  const prepared=prepareDeltaMatch(state,false,plan,undefined,false,rival);
  if (!prepared.draft || prepared.draft.champion || prepared.draft.arenaEvent || prepared.draft.rivalName !== rival) return;
  const delta=settleDeltaMatch(lockDeltaTactic(prepared,plan),plan);
  const round=receipt(delta,rival);
  if (!round || delta.matchSeq !== state.matchSeq+1 || delta.draft) return;
  const entry={...book.active,rounds:[...book.active.rounds,round]};
  return {delta,book: entry.rounds.length === CROWN_SERIES_RIVALS.length
    ? {version:1 as const,career:book.career,latest:entry} : {...book,active:entry}};
}

const integer=(n:unknown,min=0)=>typeof n === 'number' && Number.isSafeInteger(n) && n>=min;
function decodeEntry(raw:unknown,state:DeltaState,complete:boolean):Entry | undefined {
  if (!raw || typeof raw!=='object') return;
  const e=raw as Entry;
  if (!integer(e.id,1) || !integer(e.startSeq) || e.startSeq>state.matchSeq || !CROWN_SERIES_RIVALS.includes(e.first) ||
      !Array.isArray(e.rounds) || (complete ? e.rounds.length!==2 : e.rounds.length>=2)) return;
  const rivals=[e.first,others(e.first)];
  const rounds:Round[]=[];
  let seq=e.startSeq;
  for (const [index,r] of e.rounds.entries()) {
    if (!r || typeof r!=='object' || r.rival!==rivals[index] || !integer(r.seq,1) || r.seq<=seq || r.seq>state.matchSeq ||
        !integer(r.gamesFor) || !integer(r.gamesAgainst) || Math.max(r.gamesFor,r.gamesAgainst)>5 ||
        Math.max(r.gamesFor,r.gamesAgainst)<4 || r.gamesFor===r.gamesAgainst ||
        typeof r.won!=='boolean' || (r.gamesFor>r.gamesAgainst)!==r.won) return;
    const canonical=state.world?.rivals[r.rival];
    if (!canonical || (r.won ? canonical.won<1 : canonical.played<=canonical.won)) return;
    if (r.seq===state.matchSeq) {
      const match=receipt(state,r.rival);
      if (!match || match.gamesFor!==r.gamesFor || match.gamesAgainst!==r.gamesAgainst || match.won!==r.won) return;
    }
    seq=r.seq;
    rounds.push({rival:r.rival, seq, gamesFor:r.gamesFor, gamesAgainst:r.gamesAgainst, won:r.won});
  }
  return {id:e.id,startSeq:e.startSeq,first:e.first,rounds};
}

export function readCrownSeries(raw:unknown,state:DeltaState):CrownSeries | undefined {
  if (!raw || typeof raw !== 'object' || !established(state)) return;
  const b=raw as CrownSeries;
  if (b.version!==1 || b.career!==state.athlete.createdAtMs) return;
  const active=decodeEntry(b.active,state,false),latest=decodeEntry(b.latest,state,true);
  if ((b.active!==undefined&&!active) || (b.latest!==undefined&&!latest) ||
      (active && latest && (active.id<=latest.id || active.startSeq<latest.rounds.at(-1)!.seq))) return;
  if (!active && !latest) return;
  return {version:1,career:b.career,...(active ? {active} : {}),...(latest ? {latest} : {})};
}


function verifiedPendingCrownRound(state: DeltaState, book: CrownSeries | undefined) {
  if (!canUseCrownSeries(state)) return;
  const verified = readCrownSeries(book, state);
  const entry = verified?.active;
  const rival = nextCrownSeriesPair(verified);
  if (!entry || !rival) return;
  if (entry.rounds.length === 1) return { round:2 as const, rival };
  // Only the same exact, explicitly opened and not-yet-played first round.
  if (entry.startSeq === state.matchSeq && state.matchSeq > 0) return { round:1 as const, rival };
}

/** The earned Round 2 shortcut does not require a remembered plan. */
export function earnedCrownSeriesContinuation(state: DeltaState, book: CrownSeries | undefined) {
  const next = verifiedPendingCrownRound(state, book);
  return next?.round === 2 ? next : undefined;
}


export type DurableCrownPreparation = CrownSeriesPreparation & Readonly<{ version:1; frontier:number }>;

function exactCrownPreparation(a:DurableCrownPreparation, b:DurableCrownPreparation | undefined) {
  return Boolean(b && a.version === b.version && a.frontier === b.frontier && a.career === b.career &&
    a.seq === b.seq && a.id === b.id && a.rival === b.rival && a.plan === b.plan);
}

export const crownPreparationPreference = objectivePreference('crown-series-preparation-v1', (value): DurableCrownPreparation | undefined => {
  if (!value || typeof value !== 'object') return;
  const x = value as DurableCrownPreparation;
  if (x.version !== 1 || !integer(x.career) || x.frontier !== FRONTIERS.length ||
      !integer(x.id,1) || !integer(x.seq,1) || !CROWN_SERIES_RIVALS.includes(x.rival) ||
      !DELTA_PLANS.includes(x.plan)) return;
  return { version:1, frontier:x.frontier, career:x.career, id:x.id, seq:x.seq, rival:x.rival, plan:x.plan };
});

/** Check the latest preference at the first-round Remember gesture. This is a
 * local presentation check, not a lock or a mutation of career authority. */
export function rememberFirstCrownPreparation(namespace:string, next:DurableCrownPreparation, storage?:ObjectiveRead & ObjectiveWrite) {
  const latest = crownPreparationPreference.read(namespace,storage);
  if (latest?.career === next.career &&
      (latest.seq > next.seq || (latest.seq === next.seq &&
        (latest.id > next.id || (latest.id === next.id && latest.rival !== next.rival))))) return false;
  crownPreparationPreference.write(namespace,next,storage);
  return exactCrownPreparation(next,crownPreparationPreference.read(namespace,storage));
}

export function clearCrownPreparation(namespace:string, stale:DurableCrownPreparation, storage?:ObjectiveRead & ObjectiveWrite) {
  return resetObjectiveIfCurrent(stale,() => crownPreparationPreference.read(namespace,storage),
    () => crownPreparationPreference.write(namespace,undefined,storage));
}

export function canRememberCrownPreparation(state: DeltaState, book: CrownSeries | undefined) {
  return Boolean(verifiedPendingCrownRound(state, book));
}

/** Save deliberate intent, never a match entitlement or an ordinary result. */
export function durableCrownPreparation(state:DeltaState, book:CrownSeries | undefined, plan:MatchPlan): DurableCrownPreparation | undefined {
  if (!canRememberCrownPreparation(state,book)) return;
  const visit = crownSeriesPreparation(state,book,plan);
  if (visit) return { version:1, frontier:state.cleared, ...visit };
}

export function restoreCrownPreparation(state:DeltaState, book:CrownSeries | undefined, saved:DurableCrownPreparation | undefined) {
  if (!saved || saved.version !== 1 || saved.frontier !== state.cleared ||
      !verifiedPendingCrownRound(state,book)) return;
  return currentCrownSeriesPreparation(state,book,saved) && saved;
}

/** Before the first result, Home offers a return only on the player's explicit
 * remembered exact plan. The previously earned Round 2 route is unchanged. */
export function crownSeriesHomeContinuation(state: DeltaState, book: CrownSeries | undefined, saved: DurableCrownPreparation | undefined) {
  const next = verifiedPendingCrownRound(state, book);
  if (next?.round === 2) return next;
  return next?.round === 1 && restoreCrownPreparation(state,book,saved) ? next : undefined;
}

/** Only the same career's current authority view may discard a consumed or cancelled preference. */
export function shouldDiscardCrownPreparation(state:DeltaState, book:CrownSeries | undefined, saved:DurableCrownPreparation,
  previouslyRecalled?:DurableCrownPreparation) {
  if (state.athlete.createdAtMs !== saved.career || state.matchSeq < saved.seq || !canUseCrownSeries(state)) return false;
  if (state.matchSeq > saved.seq) return true;
  if (book && book.career !== saved.career) return false;
  const current = readCrownSeries(book,state);
  // No active series at the same sequence is ambiguous after a stale reopen.
  // Only expire the plan this mounted authority view actually recalled before it vanished.
  if (!current?.active) return exactCrownPreparation(saved,previouslyRecalled);
  if (current.active.id < saved.id) return false;
  return current.active.id > saved.id || nextCrownSeriesPair(current) !== saved.rival;
}
