import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { playCareer } from '../../../scripts/economy-pilot/playable';
import { BASE_SEED } from '../../../scripts/economy-pilot/trace';
import { careerView, STARTING_RANK } from '../careerReputation/model';
import { ResultWorld } from './CareerWorld';
import { bannerCount, bannerSpots, bannerWidth, bringFans, courtFame, fameLevel, seatsFor } from './courtFame';
import { CROWD } from './courtSpectacle';

const EDGES = [226, 306, 397, 498, 588, 670];
it('fills the hall as the name grows and never empties it', () => {
  for (const own of CROWD) {
    expect(seatsFor(own, 0)).toEqual(own);
    for (let n = 1; n <= 11; n++) for (const i of [0, 1] as const) { expect(seatsFor(own, n)[i]).toBeGreaterThanOrEqual(seatsFor(own, n - 1)[i]); expect(seatsFor(own, n)[i]).toBeLessThanOrEqual(14); }
  }
  expect([0, 1, 4, 7, 11].map(bannerCount)).toEqual([0, 1, 2, 3, 3]);
  expect(fameLevel(0, 0)).toBe(0); expect(fameLevel(4, 7)).toBe(11);
});
it('keeps every banner inside the glass and apart from the next one, whatever the name', () => {
  for (const name of ['Al', 'Leon', 'Maximiliano', 'WWWWWWWWWWWWWWWWWW']) for (let n = 1; n <= 11; n++) {
    const at = bannerSpots(name, n, EDGES), half = bannerWidth(name) / 2;
    expect(at.length).toBeGreaterThan(0);
    expect(at[0]! - half).toBeGreaterThanOrEqual(226); expect(at.at(-1)! + half).toBeLessThanOrEqual(670);
    for (let i = 1; i < at.length; i++) expect(at[i]! - at[i - 1]!).toBeGreaterThan(half * 2);
  }
  expect(bannerSpots('Leon', 0, EDGES)).toEqual([]);
});
it('is nobody until the career says otherwise', () => {
  expect(courtFame().level).toBe(0);
  bringFans({ name: 'Leon', level: 5 }); expect(courtFame().name).toBe('Leon');
  bringFans(undefined); expect(courtFame().level).toBe(0);
});
it('never calls a champion an unknown name', () => {
  const name = (cleared: number) => careerView({ cleared, matchSeq: 0 } as never, { career: { v: 1, log: [], perks: [], projects: 0 } } as never)!.name;
  expect(name(0)).toEqual(STARTING_RANK);
  expect([1, 2, 3, 4].map(n => name(n)[0])).toEqual(['Club champion', 'Regional champion', 'Masters champion', 'Arena champion']);
});
it('shows the banner on the result of the set that won a club title, and on no other', async () => {
  const shown: number[] = [], won: number[] = []; let cleared = 0;
  await playCareer(BASE_SEED, 'returning', 'rpg3', 14, 'mixed', (s, n) => {
    if (s.delta.cleared > cleared) won.push(n);
    cleared = s.delta.cleared;
    if (renderToStaticMarkup(<ResultWorld ru={false} you="Leon" state={s.delta} inc={s.inc} />).includes('Leon</b>')) shown.push(n);
  }, Array.from({ length: 14 }, (_, i) => i + 1), .6, 'top', undefined, false, 2, true, false, { reputation: true, world: true, unified: true });
  expect(won.length).toBeGreaterThan(0);
  expect(shown).toEqual(won);
}, 60_000);
