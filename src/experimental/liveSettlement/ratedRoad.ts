/**
 * What binds every entry of a Unified Alpha ledger to the career, not only the last one (docs/unified-alpha-challenge.md).
 *
 * The strength a result was counted with is not taken from the entry: it is worked out again from the career, the club the
 * player was in and the pair. For a bracket set the pair itself is worked out too: the whole road is walked again from the
 * ledger, entry by entry, and must end exactly where the career stands. A forfeit, a repeat or an edited file can therefore
 * not turn a weak pair into a strong one, leave a lost round out or move a result to another event.
 */
import { callAxes } from '../longTerm/callPair';
import { ROAD_TITLE_AT, freshRoad, roadChampionAxes, roadEnter, roadForfeit, roadNext, roadRole, roadSettle, type RoadMark, type RoadV1 } from '../longTerm/preCrownRoad';
import { roadPoints, type RoadFieldId } from '../longTerm/roadFields';
import { deltaRival, type DeltaMatchDraft, type DeltaState } from '../w19/deltaEngine';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { canonicalJson } from './digest';
import { foeStrength, ratedKindOf, type RatedKind, type RatedRound, type RatingV1 } from './ratingLedger';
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
export function countedAs(career: DeltaState, draft: DeltaMatchDraft): { foe: number; road: RatedRound | null } {
  const foe = pairStrength(career, career.roadV1!.field!, career.cleared, ratedKindOf(draft), draft.rivalName, draft.roadGameV1);
  if (foe === undefined) throw new Error(`no strength for ${draft.rivalName}`);
  return { foe, road: roundOf(draft.roadGameV1) };
}

/** Walks the road again from the ledger. True only when it gives every strength, every pair and the road as it is stored. */
export function ledgerHoldsRoad(career: DeltaState, ledger: RatingV1): boolean {
  const stored = career.roadV1, field = ledger.field;
  if (!stored || !field || stored.field !== field) return false;
  let road: RoadV1 = freshRoad(field), club = 0, rating = 0, best = 0;
  const met = new Map<string, [played: number, won: number]>();
  const enter = (kind: 'open' | 'title'): boolean => {
    // The gate is asked at the entry, which may be before ordinary sets that are in the ledger ahead of the first round.
    if (club > LAST || kind === 'title' && best < ROAD_TITLE_AT[club]!) return false;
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
    if (pairStrength(career, field, club, entry.kind, entry.rival, mark) !== entry.foe) return false;
    rating = entry.rating; best = Math.max(best, rating);
    if (entry.t === 'match' && club <= LAST) {
      const row = met.get(entry.rival) ?? [0, 0];
      met.set(entry.rival, [row[0] + 1, row[1] + Number(won)]);
    }
    if (!mark) continue;
    const after = entry.t === 'forfeit' ? roadForfeit(road, mark, entry.seq) : roadSettle(road, mark, entry.seq, won);
    if (!after) return false;
    road = after;
    if (!road.active) best = rating;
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
  return club === career.cleared && canonicalJson(road) === canonicalJson(stored);
}
