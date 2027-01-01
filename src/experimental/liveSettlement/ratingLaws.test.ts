import { describe, expect, it } from 'vitest';
import { ROAD_TITLE_AT, roadChampionAxes } from '../longTerm/preCrownRoad';
import { foeStrength, freshAlphaRating, freshRating, recordForfeit, recordRatedMatch, validRating, type RatingEvidence, type RatingV1 } from './ratingLedger';
import { ALPHA_RATING_LAW, FOE_SCALE, foeRating, RATING_LAWS, ratingStakes, ratingStep, type RatingLawId } from './ratingLaws';

const RATINGS = Array.from({ length: 121 }, (_, i) => i * 5), FOES = Array.from({ length: 53 }, (_, i) => 10 + i);

describe('candidate rating laws', () => {
  it('the TEST plays the accepted +6/−2 until the owner chooses', () => {
    expect(ALPHA_RATING_LAW).toBe('fixed');
    for (const rating of RATINGS) for (const foe of FOES) expect(ratingStakes('fixed', rating, foe)).toEqual({ win: 6, loss: 2 });
  });

  it('puts every club champion at the rating that opens that Championship, and never falls with strength', () => {
    expect(FOE_SCALE.slice(1).map(([, rating]) => rating)).toEqual([...ROAD_TITLE_AT]);
    for (const [chapter, at] of ROAD_TITLE_AT.entries()) expect(foeRating(foeStrength(roadChampionAxes('open', chapter)))).toBe(at);
    for (const foe of FOES) { expect(Number.isSafeInteger(foeRating(foe))).toBe(true); expect(foeRating(foe + 1)).toBeGreaterThanOrEqual(foeRating(foe)); }
  });

  it('keeps every stake a whole number inside its limits, and a win always worth more than nothing', () => {
    for (const law of RATING_LAWS) for (const rating of RATINGS) for (const foe of FOES) {
      const { win, loss } = ratingStakes(law, rating, foe);
      expect(Number.isSafeInteger(win) && win >= 2 && win <= 10, `${law} ${rating} ${foe}`).toBe(true);
      expect(Number.isSafeInteger(loss) && loss >= 0 && loss <= 4, `${law} ${rating} ${foe}`).toBe(true);
    }
  });

  it('eased protects a newcomer and slows down; a stronger pair never pays less or costs more', () => {
    expect([0, 49, 50, 150, 250, 420].map(r => ratingStakes('eased', r, 30))).toEqual([{ win: 8, loss: 0 }, { win: 8, loss: 0 }, { win: 8, loss: 1 }, { win: 7, loss: 2 }, { win: 6, loss: 3 }, { win: 4, loss: 3 }]);
    expect(ratingStakes('hybrid', 20, 10).loss).toBe(0);
    for (const law of ['rival', 'hybrid'] as const) for (const rating of RATINGS) for (const foe of FOES) {
      const now = ratingStakes(law, rating, foe), stronger = ratingStakes(law, rating, foe + 1);
      expect(stronger.win).toBeGreaterThanOrEqual(now.win);
      expect(stronger.loss).toBeLessThanOrEqual(now.loss);
    }
  });

  it('a forfeit is never cheaper than a loss or than −2, and nothing goes below zero', () => {
    for (const law of RATING_LAWS) for (const rating of RATINGS) for (const foe of FOES) {
      const lost = ratingStep(law, rating, 'lost', foe), left = ratingStep(law, rating, 'forfeit', foe);
      expect(left.rating).toBeLessThanOrEqual(lost.rating);
      expect(left.rating).toBe(Math.max(0, rating - Math.max(2, ratingStakes(law, rating, foe).loss)));
      expect(left.change).toBe(left.rating - rating);
    }
  });
});

describe('Unified Alpha ledger', () => {
  const evidence = (ledger: RatingV1): RatingEvidence => {
    const sets = ledger.log.filter(e => e.t === 'match');
    return { career: ledger.career, matchSeq: sets.length, earnedSets: sets.map(e => e.matchId), wins: sets.map(e => e.won ? '1' : '0').join(''),
      closed: { cup: [], league: [] }, crownLost: {}, arenas: [], formats: [], checkpoint: false };
  };
  const play = (law: RatingLawId) => [true, false, true, true, false].reduce((ledger, won, i) =>
    recordRatedMatch(ledger, { seq: i + 1, matchId: 'm' + (i + 1), kind: 'club', rival: 'A & B', won, foe: 15 + i * 3 }), freshAlphaRating('77', law));

  it('reads back every law exactly and refuses a changed pair strength, law, change or profile', () => {
    for (const law of RATING_LAWS) {
      const ledger = play(law), at = evidence(ledger);
      expect(validRating(ledger, at), law).toBe(true);
      expect(validRating(JSON.parse(JSON.stringify(ledger)), at)).toBe(true);
      const entry = ledger.log.at(-1)!, last = (edit: object) => ({ ...ledger, log: [...ledger.log.slice(0, -1), { ...entry, ...edit }] });
      expect(validRating(last({}), { ...at, lastFoe: { seq: 5, foe: entry.foe! } })).toBe(true);
      expect(validRating(last({}), { ...at, lastFoe: { seq: 5, foe: entry.foe! + 1 } })).toBe(false);
      for (const bad of [last({ change: 99 }), last({ foe: 2 }), last({ foe: 20.5 }), { ...ledger, rating: ledger.rating + 1 }, { ...ledger, law: 'easy' }, { ...ledger, v: 2 },
        { ...ledger, profile: 'unified-rating-test' }, { ...ledger, extra: 1 }]) expect(validRating(bad, at)).toBe(false);
      const { law: _law, ...lawless } = ledger;
      expect(validRating(lawless, at)).toBe(false);
    }
    const fixed = play('fixed');
    expect(fixed.rating).toBe(6 - 2 + 12 - 2);
    expect(validRating({ ...fixed, law: 'eased' }, evidence(fixed))).toBe(false);
  });

  it('leaves the ledger of the rating TEST byte for byte as it was', () => {
    const old = recordRatedMatch(freshRating('77'), { seq: 1, matchId: 'm1', kind: 'club', rival: 'A & B', won: true });
    expect(JSON.stringify(old)).toBe('{"v":2,"profile":"unified-rating-test","career":"77","rating":6,"log":[{"t":"match","seq":1,"matchId":"m1","kind":"club","rival":"A & B","won":true,"rating":6,"change":6}]}');
    expect(validRating(old, evidence(old))).toBe(true);
    expect(validRating({ ...old, law: 'fixed' }, evidence(old))).toBe(false);
  });

  it('a forfeit closes the open set once and costs at least two', () => {
    const open = { reservation: 9, seq: 1, kind: 'club' as const, rival: 'A & B', setup: 'abcdef12', event: null, foe: 15 };
    const ledger = { ...freshAlphaRating('77', 'eased'), rating: 30, open };
    const out = recordForfeit(ledger, 9)!;
    expect(out).toMatchObject({ rating: 28, log: [{ t: 'forfeit', foe: 15, change: -2 }] });
    expect(recordForfeit(out, 9)).toBeNull();
  });
});
