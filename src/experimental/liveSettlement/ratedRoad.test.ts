import { describe, expect, it } from 'vitest';
import { newGame } from '../../../scripts/economy-pilot/playable';
import { ROAD_TITLE_AT, freshRoad, roadEnter, roadForfeit, roadNext, roadSettle, type RoadV1 } from '../longTerm/preCrownRoad';
import { ROAD_FIELDS, type RoadFieldId } from '../longTerm/roadFields';
import { hash } from '../longTerm/npcWorld';
import { prepareDeltaMatch, type DeltaState } from '../w19/deltaEngine';
import { MemoryAuthority } from './authority';
import { ledgerHoldsRoad, countedAs } from './ratedRoad';
import { freshAlphaRating, ledgerStep, ratedKindOf, type RatingEntry, type RatingV1 } from './ratingLedger';
import { ordinaryRoster } from './threePairRoster';

const MARKS = { sportMasteryFreshV1: 1, arenaWinTourTestV1: 1, ratingTestV1: 1, preCrownTestV1: 1, rarityPoolV1: 7, equipmentBalanceV1: 1, skillWeb: 2, unifiedAlphaTestV1: 1 } as const;
const fresh = async () => (await newGame(new MemoryAuthority(), 'rpg3', false, false, 2, true, true, true, true, false, true, false, false, false, true, MARKS).open(Date.UTC(2026, 11, 28, 8))).save.delta;

/** A whole road from the career's own draws: results are decided by a fixed hash, every seventh set is ordinary, every eleventh is left. */
function walk(born: DeltaState, field: RoadFieldId): { career: DeltaState; ledger: RatingV1 } {
  let road: RoadV1 = freshRoad(field), ledger = freshAlphaRating('77', 'hybrid', field), cleared = 0, seq = 0;
  const rivals: Record<string, { played: number; won: number }> = {};
  for (let i = 1; cleared < 4 && i < 1500; i++) {
    const at = (r = road): DeltaState => ({ ...born, cleared, matchSeq: seq, draft: null, roadV1: r });
    const ordinary = i % 7 === 0;
    if (!ordinary && !road.active) road = roadEnter(road, ledger.rating >= ROAD_TITLE_AT[cleared]! ? 'title' : 'open', cleared);
    const next = ordinary ? undefined : roadNext(at())!;
    const name = ordinary ? ordinaryRoster(cleared, true)[i % 3]!.name : undefined;
    const { draft } = prepareDeltaMatch(at(), next?.champion ?? false, 'balanced', undefined, false, name, undefined, undefined, undefined, undefined, next ? true : undefined);
    const counted = countedAs(at(), draft!), kind = ratedKindOf(draft!), rival = draft!.rivalName, won = hash('walk', i) % 100 < 78;
    const base = { kind, rival, ...counted };
    if (i % 11 === 0) {
      const next11 = ledgerStep(ledger, 'forfeit', counted.foe);
      ledger = { ...ledger, rating: next11.rating, log: [...ledger.log, { t: 'forfeit', seq: seq + 1, reservation: i, setup: 'abcdef12', event: null, ...base, ...next11 }] };
      if (next) road = roadForfeit(road, next.mark, seq + 1)!;
      continue;
    }
    seq++;
    const step = ledgerStep(ledger, won ? 'won' : 'lost', counted.foe);
    ledger = { ...ledger, rating: step.rating, log: [...ledger.log, { t: 'match', seq, matchId: 'm' + seq, won, ...base, ...step }] };
    rivals[rival] = { played: (rivals[rival]?.played ?? 0) + 1, won: (rivals[rival]?.won ?? 0) + Number(won) };
    if (next) { road = roadSettle(road, next.mark, seq, won)!; if (won && next.champion) cleared++; }
  }
  return { career: { ...born, cleared, matchSeq: seq, draft: null, roadV1: road, world: { ...born.world!, rivals } }, ledger };
}

describe('the road and the ledger of a Unified Alpha career prove each other', () => {
  it('a whole road holds for every field, and no single entry can be changed', async () => {
    const born = await fresh();
    for (const field of Object.keys(ROAD_FIELDS) as RoadFieldId[]) {
      const { career, ledger } = walk(born, field);
      expect(career.cleared, field).toBe(4);
      expect(ledgerHoldsRoad(career, ledger), field).toBe(true);
      expect(ledgerHoldsRoad(career, JSON.parse(JSON.stringify(ledger)))).toBe(true);
      if (field !== 'ladder') continue;
      const edited = (i: number, edit: object) => ledgerHoldsRoad(career, { ...ledger, log: ledger.log.map((e, k) => k === i ? { ...e, ...edit } as RatingEntry : e) });
      for (let i = 0; i < ledger.log.length; i += 5) {
        const entry = ledger.log[i]!;
        expect(edited(i, { foe: entry.foe! + 1 }), `${i} strength`).toBe(false);
        expect(edited(i, { road: entry.road ? null : { kind: 'open', edition: 1, round: 0 } }), `${i} round`).toBe(false);
        expect(edited(i, { rival: 'Santi & Clara' === entry.rival ? 'Irene & Omar' : 'Santi & Clara' }), `${i} pair`).toBe(false);
        // The result of an ordinary set is bound by the career's own list of wins (validRating).
        if (entry.t === 'match' && entry.road) expect(edited(i, { won: !entry.won }), `${i} result`).toBe(false);
        if (entry.road) expect(ledgerHoldsRoad(career, { ...ledger, log: ledger.log.filter((_, k) => k !== i) }), `${i} left out`).toBe(false);
      }
    }
  }, 60_000);

  it('refuses another field, a road ahead of its ledger and a Championship entered below its gate', async () => {
    const born = await fresh(), { career, ledger } = walk(born, 'ladder'), road = career.roadV1!;
    expect(ledgerHoldsRoad({ ...career, roadV1: { ...road, field: 'even' } }, ledger)).toBe(false);
    expect(ledgerHoldsRoad(career, { ...ledger, field: 'even' })).toBe(false);
    expect(ledgerHoldsRoad({ ...career, cleared: 3 }, ledger)).toBe(false);
    expect(ledgerHoldsRoad({ ...career, roadV1: { ...road, opens: road.opens + 1 } }, ledger)).toBe(false);
    expect(ledgerHoldsRoad({ ...career, roadV1: { ...road, last: { ...road.last!, at: road.last!.at - 1 } } }, ledger)).toBe(false);
    const start = { ...born, roadV1: roadEnter(freshRoad('ladder'), 'open', 0) }, empty = freshAlphaRating('77', 'hybrid', 'ladder');
    expect(ledgerHoldsRoad(start, empty)).toBe(true);
    expect(ledgerHoldsRoad({ ...start, roadV1: roadEnter(freshRoad('ladder'), 'title', 0) }, empty)).toBe(false);
  }, 60_000);
});
