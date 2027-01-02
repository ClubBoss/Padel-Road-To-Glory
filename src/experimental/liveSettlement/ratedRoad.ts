import {comparablePairOf} from '../longTerm/comparableRating';
/**
 * What binds every entry of a Unified Alpha ledger to the career, not only the last one (docs/unified-alpha-challenge.md).
 *
 * The strength a result was counted with is not taken from the entry: it is worked out again from the career, the club the
 * player was in and the pair. For a bracket set the pair itself is worked out too: the whole road is walked again from the
 * ledger, entry by entry, and must end exactly where the career stands. A forfeit, a repeat or an edited file can therefore
 * not turn a weak pair into a strong one, leave a lost round out or move a result to another event.
 */
import {worldLadderProfileForName,admittedWorldLadderProfile,worldCohortReference} from '../longTerm/ratedWorldChoices';
import { DELTA_ARENA_RIVALS } from '../w19/deltaEngine';
import { veteranRevisitRival } from '../road8/clubRevisit';
import { divisionPairs } from '../longTerm/rankedWorld';
import type { RankedCupPair, RankedCupEvent, RankedCupTier } from '../longTerm/rankedCup';
import type { CandidateSave } from './candidateSave';
import { worldGates, isWorldRatingLaw, titleGates } from './ratingLaws';
import { callAxes, GUESTS, worldPairs } from '../longTerm/callPair';
import { freshRoad, roadChampionAxes, roadEnter, roadForfeit, roadNext, roadRole, roadSettle, type RoadMark, type RoadV1 } from '../longTerm/preCrownRoad';
import { roadPoints, type RoadFieldId } from '../longTerm/roadFields';
import { deltaRival, type DeltaMatchDraft, type DeltaState } from '../w19/deltaEngine';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { canonicalJson } from './digest';
import { foeStrength, ratedKindOf, type RatedKind, type RatedRound, type RatingEntry, type RatingV1, worldRatingPeak } from './ratingLedger';
import { ordinaryRoster } from './threePairRoster';

const LAST = FRONTIERS.length - 1;
/** The card that a club's regular pair plays with in this career, as a prepared ordinary set has it. */
function regularStrength(career: DeltaState, club: number, name: string): number | undefined {
  const rival = deltaRival({ ...career, cleared: club, draft: null }, false, 'club', undefined, false, name);
  return rival.name === name ? foeStrength(rival.axes) : undefined;
}
/** The strength a set against this pair is counted with, or undefined when this career cannot meet the pair there. */
function pairStrength(career: DeltaState, field: RoadFieldId, club: number, kind: RatedKind, rival: string, mark: RoadMark | undefined): number | undefined {
  if (club <= LAST) {
    if (kind !== 'club' && kind !== 'title' || (kind === 'title') && !mark) return undefined;
    const champion = kind === 'title', role = roadRole({ champion, ...(mark ? { roadGameV1: mark } : {}) });
    const card = champion ? foeStrength(roadChampionAxes('title', club)) : mark?.foe ? foeStrength(mark.foe.axes) : regularStrength(career, club, rival);
    return card === undefined ? undefined : card + roadPoints(field, club, role);
  }
  // After the Crown the rating opens nothing. An event counts as the last champion; a club set as the pair's own club card.
  if (kind !== 'club') return foeStrength(roadChampionAxes('open', LAST)) + roadPoints(field, LAST, 'champion');
  for (let home = LAST; home >= 0; home--) {
    const card = ordinaryRoster(home, true).find(pair => pair.name === rival);
    if (card) return foeStrength(card.axes) + roadPoints(field, home, 'pair');
  }
  return foeStrength(callAxes('control')) + roadPoints(field, LAST, 'pair');
}
export const roundOf = (mark: RoadMark | undefined): RatedRound | null => mark ? { kind: mark.kind, edition: mark.edition, round: mark.round } : null;
/** What a ledger of this TEST writes about the prepared set besides its pair. */
/** Post-Arena rating reference, separate from the real court law. The tier
 * premium is fixed before play; card variations within a tier remain real.
 * Ordinary friends/revisits/calls use the conservative Arena card; match
 * history cannot distinguish every historical friendly variant by name alone. */
const CUP_REFERENCE: Readonly<Record<RankedCupTier, number>> = {open:15,regional:25,national:15,world:25};
const LEAGUE_REFERENCE = {3:53,2:59,1:65} as const;
export function cupStrength(pair: RankedCupPair, tier: RankedCupTier) {
  const card = pair.role === 'world' ? pair.worldProfile.axes : pair.role === 'veteran' ? veteranRevisitRival(pair.club,pair.name)?.axes : ordinaryRoster(pair.club,true).find(p=>p.name===pair.name)?.axes;
  return card ? foeStrength(card) + CUP_REFERENCE[tier] : undefined;
}
export const leagueStrength = (div: 1|2|3|undefined) => 42 + (div ? LEAGUE_REFERENCE[div] : 0);
const regularReference = (identity: string, name: string) => {
  const known=FRONTIERS.some((f,i)=>f.champion.name===name||ordinaryRoster(i,true).some(p=>p.name===name))||GUESTS.some(p=>p.name===name)||worldPairs(identity).some(p=>p.name===name);
  return known?Math.min(42,foeStrength(ordinaryRoster(LAST,true).find(p=>p.name===name)?.axes ?? callAxes('control'))):undefined;
};
const arenaReference = (name: string) => {
  const pair=Object.values(DELTA_ARENA_RIVALS).find(p=>p.name===name);
  return pair ? foeStrength(pair.axes) : undefined;
};
const cupsOf=(save: CandidateSave) => [...(save.rankedCupV1?.completed??[]),...(save.rankedCupV1?.cancelled??[]),...(save.rankedCupV1?.active?[save.rankedCupV1.active]:[])];
const leaguesOf=(save: CandidateSave) => [...(save.rankedWorldV1?.completed??[]),...(save.rankedWorldV1?.cancelled??[]),...(save.rankedWorldV1?.active?[save.rankedWorldV1.active]:[])];
const cupReference=(event: RankedCupEvent|undefined,rival:string,rivalId?:string) => {
  const pair=event?.roster.find(p=>p.name===rival&&(!rivalId||p.id===rivalId));
  return pair&&event?cupStrength(pair,event.tier??'open'):undefined;
};
function historicalWorldStrength(save: CandidateSave, entry: RatingEntry): number|undefined {
  const match = entry.t==='match';
  const cup = cupsOf(save).find(e=>match?e.legs.some(l=>l.seq===entry.seq&&l.matchId===entry.matchId):entry.kind==='cup'&&entry.event&&'ordinal' in entry.event&&e.ordinal===entry.event.ordinal);
  const league = leaguesOf(save).find(e=>match?e.legs.some(l=>l.seq===entry.seq&&l.matchId===entry.matchId):entry.kind==='league'&&entry.event&&'ordinal' in entry.event&&e.ordinal===entry.event.ordinal);
  if(cup) return entry.kind==='cup'?cupReference(cup,entry.rival,match?cup.legs.find(l=>l.seq===entry.seq)?.rivalId:undefined):undefined;
  if(league) {
    const id = match ? league.legs.find(l=>l.seq===entry.seq)?.rivalId : undefined;
    const pair = league.div ? divisionPairs(save.identity,league.ordinal,league.div).find(p=>p.name===entry.rival&&(!id||p.id===id)) : ordinaryRoster(LAST,true).find(p=>p.name===entry.rival);
    return entry.kind==='league'&&pair?leagueStrength(league.div):undefined;
  }
  if(entry.kind==='world'){const p=worldLadderProfileForName(save.identity,entry.rival);return p&&admittedWorldLadderProfile(save,p,entry.seq)?worldCohortReference(p):undefined;}
  if(entry.kind==='tour')return arenaReference(entry.rival);
  return entry.kind==='club'?regularReference(save.identity,entry.rival):undefined;
}
function preparedWorldStrength(save: CandidateSave, draft: DeltaMatchDraft): number|undefined {
  const kind=ratedKindOf(draft);
  if(kind==='cup')return cupReference(save.rankedCupV1?.active,draft.rivalName);
  if(kind==='league')return leagueStrength(save.rankedWorldV1?.active?.div);
  if(kind==='world')return draft.worldCourtV1&&admittedWorldLadderProfile(save,draft.worldCourtV1)?worldCohortReference(draft.worldCourtV1):undefined;
  if(kind==='tour')return arenaReference(draft.rivalName);
  return kind==='club'?regularReference(save.identity,draft.rivalName):undefined;
}
export function countedAs(career: DeltaState, draft: DeltaMatchDraft, save?: CandidateSave): { foe: number; road: RatedRound | null; opponentId?:string } {
  if(save?.ratingV1?.law==='world-comparable-elo'){const p=comparablePairOf(save.identity,draft);return {foe:p?.reference??-1,opponentId:p?.id??'unrated:'+ratedKindOf(draft)+':'+draft.rivalName,road:roundOf(draft.roadGameV1)};}
  const foe = isWorldRatingLaw(save?.ratingV1?.law)&&save&&career.cleared>LAST?preparedWorldStrength(save,draft):pairStrength(career, career.roadV1!.field!, career.cleared, ratedKindOf(draft), draft.rivalName, draft.roadGameV1);
  if (foe === undefined) throw new Error(`no strength for ${draft.rivalName}`);
  return { foe, road: roundOf(draft.roadGameV1) };
}

/** Walks the road again from the ledger. True only when it gives every strength, every pair and the road as it is stored. */
export function ledgerHoldsRoad(career: DeltaState, ledger: RatingV1, save?: CandidateSave): boolean {
  const stored = career.roadV1, field = ledger.field;
  if (!stored || !field || stored.field !== field) return false;
  let road: RoadV1 = freshRoad(field,ledger.law==='world-comparable-elo'), club = 0, rating = 0, best = 0;
  const met = new Map<string, [played: number, won: number]>();
  const enter = (kind: 'open' | 'title'): boolean => {
    // The gate is asked at the entry, which may be before ordinary sets that are in the ledger ahead of the first round.
    if (club > LAST || kind === 'title' && best < titleGates(ledger.law)[club]!) return false;
    road = roadEnter(road, kind, club);
    return true;
  };
  for (const entry of ledger.log) {
    const won = entry.t === 'match' && entry.won, round = entry.road;
    let mark: RoadMark | undefined;
    if (round) {
      if (!road.active && !enter(round.kind)) return false;
      const next = roadNext({ ...career, cleared: club, roadV1: road });
      if (!next || canonicalJson(roundOf(next.mark)) !== canonicalJson(round) || next.name !== entry.rival || (entry.kind === 'title') !== next.champion) return false;
      mark = next.mark;
    }
    const comparable=ledger.law==='world-comparable-elo';
    const historicalCup=comparable&&save&&entry.kind==='cup'?cupsOf(save).find(e=>entry.t==='match'?e.legs.some(l=>l.seq===entry.seq&&l.matchId===entry.matchId):entry.event&&'ordinal' in entry.event&&e.ordinal===entry.event.ordinal):undefined;
    const cupId=historicalCup?.roster.find(p=>p.name===entry.rival)?.id;
    const p=comparable&&save?comparablePairOf(save.identity,{rivalName:entry.rival,roadGameV1:mark,...(cupId?{worldCourtV1:{pairId:cupId}}:{})}):undefined;
    if(comparable&&entry.opponentId!==(p?.id??'unrated:'+entry.kind+':'+entry.rival))return false;
    const foe=comparable?p?.reference??-1:isWorldRatingLaw(ledger.law)&&club>LAST ? save&&historicalWorldStrength(save,entry) : pairStrength(career, field, club, entry.kind, entry.rival, mark);
    if (foe === undefined || foe !== entry.foe) return false;
    rating = entry.rating; best = Math.max(best, rating);
    if (entry.t === 'match' && club <= LAST&&!(comparable&&entry.kind==='world')) {
      const row = met.get(entry.rival) ?? [0, 0];
      met.set(entry.rival, [row[0] + 1, row[1] + Number(won)]);
    }
    if (!mark) continue;
    const after = entry.t === 'forfeit' ? roadForfeit(road, mark, entry.seq) : roadSettle(road, mark, entry.seq, won);
    if (!after) return false;
    road = after;
    if (!road.active&&ledger.law!=='world-comparable-elo') best = rating;
    if (won && entry.kind === 'title') club++;
  }
  // An event may be open before its first round is over.
  if (stored.active && !road.active && !enter(stored.active.kind)) return false;
  // The career's own count of sets against each pair agrees.
  const rivals = career.world?.rivals ?? {}, below = career.cleared <= LAST;
  if (below && Object.keys(rivals).length !== met.size) return false;
  for (const [name, [played, wins]] of met) {
    const row = rivals[name];
    if (!row || (below ? row.played !== played || row.won !== wins : row.played < played || row.won < wins)) return false;
  }
  if (isWorldRatingLaw(ledger.law)) {
    if (!save) return false;
    // The independently validated cup book must also agree with earned rating
    // qualification at each event entry. A changed entry cannot skip a gate.
    for (const event of cupsOf(save))
      if (event.qualifiedBy !== 0 || worldRatingPeak(ledger.log.filter(e=>e.seq<=event.startedSeq)) < worldGates(ledger.law)[event.tier??'open']) return false;
  }
  return club === career.cleared && canonicalJson(road) === canonicalJson(stored);
}
