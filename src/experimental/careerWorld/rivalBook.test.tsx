import { renderToStaticMarkup } from 'react-dom/server';
import { beforeAll, expect, it } from 'vitest';
import { playCareer } from '../../../scripts/economy-pilot/playable';
import { BASE_SEED } from '../../../scripts/economy-pilot/trace';
import type { IncSave } from '../incrementalV02/extension';
import { canPrepareClubRevisit } from '../road8/clubRevisit';
import { matchIntent } from '../waveX2/waveX2Model';
import { rememberRival, type RivalMemory, type SetFact } from './model';
import { RivalBook, RivalStars } from './RivalBook';
import { freshStars, rivalBook, STARS, starsOf, starTally } from './rivalStars';

const saves = new Map<number, IncSave>();
beforeAll(async () => {
  await playCareer(BASE_SEED, 'returning', 'rpg3', 90, 'mixed', (s, n) => { saves.set(n, s); }, Array.from({ length: 90 }, (_, i) => i + 1), .6, 'top', undefined, false, 2, true, false, { reputation: true, world: true, unified: true });
}, 90_000);
const fact = (x: Partial<SetFact>): SetFact => ({ seq: 1, live: false, rival: 'Mia & Leo', won: true, gamesFor: 4, gamesAgainst: 2, champion: false, ranked: false, veteran: false, plan: 'balanced', ...x });

it('gives a star for each plan and one for 4:0, once and for good', () => {
  let m: RivalMemory | undefined;
  const play = (x: Partial<SetFact>) => { const f = fact(x); m = rememberRival(m, f); return freshStars({ ...saves.get(1)!.inc!.world!, rivals: { [f.rival]: m } }, f); };
  expect(play({ seq: 1 })).toEqual(['balanced']);
  expect(play({ seq: 2 })).toEqual([]);
  expect(play({ seq: 3, won: false, gamesFor: 1, gamesAgainst: 4, plan: 'net_pressure' })).toEqual([]);
  expect(play({ seq: 4, gamesAgainst: 0, plan: 'net_pressure' })).toEqual(['net_pressure', 'clean']);
  expect(play({ seq: 5, gamesAgainst: 0, plan: undefined })).toEqual([]);
  expect(play({ seq: 6, plan: 'patient_defense' })).toEqual(['patient_defense']);
  expect(starsOf(m)).toEqual(STARS);
  expect(starsOf(undefined)).toEqual([]);
});
it('never takes a star back and always leads to a set that can really be arranged', () => {
  let had = 0, total = 0, invited = 0;
  for (const [n, s] of saves) {
    const book = rivalBook(s.delta, s.inc!.world!), now = starTally(book);
    expect(now.have, `set ${n}`).toBeGreaterThanOrEqual(had); expect(now.total).toBeGreaterThanOrEqual(total);
    had = now.have; total = now.total;
    for (const p of book) if (p.go) { invited++; expect(p.go.veteran ? canPrepareClubRevisit(s.delta, p.go.veteran.club, p.go.veteran.rival) : matchIntent(s.delta, p.go.choice!)?.rivalName === p.name, `${n} ${p.name}`).toBe(true); }
    expect(new Set(book.map(p => p.name)).size).toBe(book.length);
  }
  expect(invited).toBeGreaterThan(0);
  expect(had).toBeGreaterThan(8);
});
it('draws the ways a pair was beaten and offers a match only when there is one', () => {
  const s = [...saves.values()].filter(x => x.delta.cleared === 4 && !x.delta.tour?.active && !x.delta.draft).at(-1)!, show = (go: boolean) => renderToStaticMarkup(<RivalBook state={s.delta} world={s.inc!.world!} onGo={go ? () => {} : undefined} />);
  expect(show(true)).toContain('<button type="button" aria-label="Play ');
  expect(show(false)).not.toContain('aria-label="Play ');
  expect(renderToStaticMarkup(<RivalStars stars={['clean']} />)).toContain('Beaten with: 4:0');
});
