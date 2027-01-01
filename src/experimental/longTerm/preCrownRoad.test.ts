import { describe, expect, it } from 'vitest';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { ordinaryRoster } from '../liveSettlement/threePairRoster';
import { deltaRival, type DeltaState } from '../w19/deltaEngine';
import { admittedRoadFoe, freshRoad, ROAD_SIZES, ROAD_TITLE_AT, roadChampionAxes, roadChampionPath, roadDraw, roadEnter, roadForfeit, roadHolds, roadNext, roadOpponent, roadPools,
  roadRounds, roadSettle, roadSurvivor, validRoad, type RoadCareer, type RoadKind, type RoadV1 } from './preCrownRoad';

const career = (identity: number, cleared = 0, road: RoadV1 = freshRoad()): RoadCareer => ({ athlete: { createdAtMs: identity }, cleared, roadV1: road, clubRatingV1: { pairs: 3 } });
const sum = (a: { power: number; agility: number; control: number }) => a.power + a.agility + a.control;
const clubNames = FRONTIERS.flatMap((f, i) => [f.champion.name, ...ordinaryRoster(i, true).map(r => r.name)]);

describe('road to the Crown: brackets', () => {
  it('has 4, 8, 8 and 16 entrants, no repeats, the champion in the other half, a club regular in every draw', () => {
    for (let chapter = 0; chapter < 4; chapter++) for (let edition = 1; edition <= 30; edition++) {
      const seats = roadDraw(career(1000 + edition), { kind: 'open', chapter, edition });
      expect(seats).toHaveLength(ROAD_SIZES[chapter]!);
      expect(new Set(seats.map(s => s.name)).size).toBe(seats.length);
      expect(seats[0]!.role).toBe('player');
      expect(seats[seats.length / 2]!.name).toBe(FRONTIERS[chapter]!.champion.name);
      expect(seats.some(s => s.role === 'regular')).toBe(true);
    }
  });

  it('keeps world pairs between the club regulars and the champion, stronger club by club, and leaves the strongest for later', () => {
    const pools = roadPools('777'), all = pools.flat();
    expect(new Set(all.map(p => p.name)).size).toBe(all.length);
    expect(all.length).toBeLessThanOrEqual(76);
    expect(all.filter(p => clubNames.includes(p.name))).toEqual([]);
    pools.forEach((pool, chapter) => {
      const f = FRONTIERS[chapter]!;
      expect(pool.length).toBeGreaterThanOrEqual(15);
      for (const p of pool) {
        expect(sum(p.axes)).toBeGreaterThanOrEqual(Math.min(...f.ordinaryRivals.map(r => sum(r.axes))));
        expect(sum(p.axes)).toBeLessThan(sum(f.champion.axes));
      }
    });
  });

  it('gives the same draw and the same pairs every time, and a new draw for a new event', () => {
    const event = { kind: 'open' as const, chapter: 3, edition: 4 };
    expect(roadDraw(career(5), event)).toEqual(roadDraw(career(5), event));
    expect(roadOpponent(career(5), event, 3)).toEqual(roadOpponent(career(5), event, 3));
    expect(roadDraw(career(5), { ...event, edition: 5 }).map(s => s.name)).not.toEqual(roadDraw(career(5), event).map(s => s.name));
  });

  it('an Open champion is likely in the final but can fall; a Championship champion is always there', () => {
    for (let chapter = 0; chapter < 4; chapter++) {
      let open = 0, title = 0; const n = 600, half = ROAD_SIZES[chapter]! / 2;
      for (let i = 0; i < n; i++) for (const kind of ['open', 'title'] as RoadKind[]) {
        const c = career(9000 + i), event = { kind, chapter, edition: 1 };
        const reaches = roadSurvivor(c, event, roadDraw(c, event), half, half).role === 'champion';
        if (kind === 'open') open += Number(reaches); else title += Number(reaches);
      }
      expect(title).toBe(n);
      expect(open / n).toBeGreaterThan(0.7);
      expect(open / n).toBeLessThan(0.92);
    }
  });

  it('moves one round per won set and ends on a loss, a forfeit or the final', () => {
    let road = roadEnter(freshRoad(), 'open', 1);
    const mark = (r: RoadV1) => roadNext(career(5, 1, r))!.mark;
    const first = mark(road);
    road = roadSettle(road, first, 1, true)!;
    expect(road.active!.wins).toEqual([1]);
    // The same round cannot be counted twice.
    expect(roadSettle(road, first, 2, true)).toBeUndefined();
    expect(roadSettle(road, mark(road), 2, false)!.last).toMatchObject({ end: 'lost', wins: [1] });
    expect(roadForfeit(road, mark(road), 2)!.last).toMatchObject({ end: 'forfeit' });
    road = roadSettle(roadSettle(road, mark(road), 3, true)!, { ...first, round: 2 }, 4, true)!;
    expect(road).toMatchObject({ opens: 1, last: { end: 'won', wins: [1, 3, 4] } });
    expect(road.active).toBeUndefined();
    expect(roadRounds(3)).toBe(4);
  });

  it('a forfeit brings the same bracket back, a result on court lets it go', () => {
    const at = (road: RoadV1) => career(5, 1, road), draw = (road: RoadV1) => roadDraw(at(road), road.active!).map(s => s.name);
    let road = roadEnter(freshRoad(), 'open', 1);
    const first = draw(road), rival = roadNext(at(road))!.name;
    road = roadForfeit(road, roadNext(at(road))!.mark, 1)!;
    expect(road.held).toEqual({ open: { chapter: 1, draw: 1 } });
    // The Championship has its own bracket and leaves the held Open alone.
    const title = roadEnter(road, 'title', 1);
    expect(title.active).not.toHaveProperty('draw');
    road = roadSettle(title, roadNext(at(title))!.mark, 1, false)!;
    expect(road.held).toEqual({ open: { chapter: 1, draw: 1 } });
    road = roadEnter(road, 'open', 1);
    expect(road.active).toMatchObject({ edition: 3, draw: 1 });
    expect([draw(road), roadNext(at(road))!.name]).toEqual([first, rival]);
    expect(validRoad(road, { cleared: 1, matchSeq: 1 })).toBe(true);
    // A second forfeit holds the same bracket, not the one of the latest entry.
    expect(roadForfeit(road, roadNext(at(road))!.mark, 2)!.held).toEqual({ open: { chapter: 1, draw: 1 } });
    road = roadSettle(road, roadNext(at(road))!.mark, 2, false)!;
    expect(road).not.toHaveProperty('held');
    expect(draw(roadEnter(road, 'open', 1))).not.toEqual(first);
    // Only an earlier event's bracket can be played again.
    expect(validRoad({ ...road, held: { open: { chapter: 1, draw: 9 } } }, { cleared: 1, matchSeq: 2 })).toBe(false);
    expect(validRoad({ ...roadEnter(road, 'open', 1), active: { kind: 'open', chapter: 1, edition: 4, wins: [], draw: 4 } }, { cleared: 1, matchSeq: 2 })).toBe(false);
  });

  it('the Championship champion of club 4 carries 4 more per attribute; Opens and earlier clubs keep the plain card', () => {
    expect(ROAD_TITLE_AT).toEqual([50, 150, 290, 420]);
    for (let chapter = 0; chapter < 4; chapter++) {
      const card = FRONTIERS[chapter]!.champion.axes, more = chapter === 3 ? 4 : 0;
      const edged = { power: card.power + more, agility: card.agility + more, control: card.control + more };
      expect(roadChampionAxes('open', chapter)).toEqual(card);
      expect(roadChampionAxes('title', chapter)).toEqual(edged);
      const state = { cleared: chapter, matchSeq: 0, roadV1: freshRoad() } as unknown as DeltaState;
      // The court set and the save's own check ask the same function, with either opening.
      for (const opening of ['w19', 'club'] as const) expect(deltaRival(state, true, opening).axes).toEqual(edged);
      expect(deltaRival({ ...state, roadV1: undefined }, true, 'w19').axes).toEqual(card);
    }
  });

  it('the Championship champion has a pair to beat in every round before the final', () => {
    for (let chapter = 0; chapter < 4; chapter++) for (let i = 0; i < 50; i++) {
      const c = career(700 + i, chapter), event = { kind: 'title' as const, chapter, edition: 1 };
      const seats = roadDraw(c, event), half = seats.length / 2, way = roadChampionPath(c, event);
      expect(way).toHaveLength(roadRounds(chapter) - 1);
      way.forEach((pair, round) => expect(seats.slice(half + 2 ** round, half + 2 ** (round + 1)).map(s => s.name)).toContain(pair.name));
      // The same pairs on every look: nothing about the other half is drawn again.
      expect(roadChampionPath(c, event)).toEqual(way);
    }
  });

  it('refuses a road whose wins are not in the ledger', () => {
    const road = { ...roadEnter(freshRoad(), 'open', 0), active: { kind: 'open' as const, chapter: 0, edition: 1, wins: [1] } };
    const c = { ...career(5, 0, road), matchSeq: 1 };
    const rival = roadOpponent(c, road.active, 0).name;
    const won = { t: 'match' as const, seq: 1, kind: 'club', rival, won: true };
    expect(roadHolds(c, [won])).toBe(true);
    for (const log of [[], [{ ...won, won: false }], [{ ...won, rival: 'Someone & Else' }], [{ ...won, t: 'forfeit' as const }], [{ ...won, kind: 'title' }]])
      expect(roadHolds(c, log)).toBe(false);
    // A club counts as cleared only with its won title set.
    expect(roadHolds({ ...career(5, 1), matchSeq: 1 }, [won])).toBe(false);
    expect(validRoad({ ...road, active: { ...road.active, chapter: 2 } }, c)).toBe(false);
    expect(validRoad({ ...road, active: { ...road.active, wins: [2] } }, c)).toBe(false);
    expect(validRoad({ ...road, extra: 1 }, c)).toBe(false);
  });

  it('admits a world pair only with its own name and strength', () => {
    const pair = roadPools('5')[0]![3]!;
    const setup = { frontierIndex: 0, rivalName: pair.name, champion: false, roadFoeV1: { id: pair.id, name: pair.name, style: pair.style, axes: pair.axes } };
    expect(admittedRoadFoe(setup)).toBe(true);
    for (const bad of [{ ...setup, champion: true }, { ...setup, rivalName: 'Mia & Leo' }, { ...setup, rivalAxes: { power: 1, agility: 1, control: 1 } },
      { ...setup, callV1: {} }, { ...setup, roadFoeV1: { ...setup.roadFoeV1, id: 'champion' } }]) expect(admittedRoadFoe(bad)).toBe(false);
  });
});
