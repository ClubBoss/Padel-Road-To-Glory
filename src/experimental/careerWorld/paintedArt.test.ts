import { existsSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { duetMatchdayBackdrop } from '../duetVisualExcellence/matchdayArt';
import { DUET_CLUB_EMBLEMS, DUET_CUP_MEDALS } from '../duetVisualExcellence/careerArt';
import { tourCupArt, visualWorldChestArt, visualWorldClubStage, visualWorldClubTrophy } from '../visualWorld/visualWorldAssets';
import { resolvePartnerPortrait } from '../waveX/waveXAssets';
import { DUET_STARTER_KIT } from '../duetVisualExcellence/kitArt';
import { kitSource } from '../waveX2/PlaytestKit';
import { projectArt } from './clubs';
import { BRANDS, HOME_THINGS } from './life';
import painted from './painted.json';
import { paintedArt, paintedLife, paintedProp, paintedSlot, paintedStageVars, worldFace } from './paintedArt';

const ordered: string[] = (JSON.parse(readFileSync('scripts/antigravity/set.json', 'utf8')) as { cells: { path: string }[] }[])
  .flatMap(sheet => sheet.cells.map(cell => cell.path)).filter(path => path.startsWith('career-art/')).map(path => path.slice(11, -5));
const older = [0, 1, 2, 3].flatMap(i => [visualWorldClubTrophy(i)!, visualWorldClubStage(i), DUET_CLUB_EMBLEMS[i]!, duetMatchdayBackdrop(i, true)!])
  .concat([1, 2, 3, 4, 5, 6, 7].map(projectArt), Object.values(DUET_CUP_MEDALS), ['open', 'regional', 'national', 'world', 'league-1', 'league-2', 'league-3'].map(t => tourCupArt(t)!),
    (['common', 'rare', 'epic', 'legendary'] as const).flatMap(g => [visualWorldChestArt(g, 'anticipation'), visualWorldChestArt(g, 'revealed')]),
    ['bag', 'camera', 'weights'].map(a => `/assets/visual-world/home/${a}.webp`), ['partner_mateo', 'partner_sofia', 'partner_lucas'].map(resolvePartnerPortrait),
    (['racket', 'jersey', 'overgrip', 'wristband'] as const).map(slot => kitSource({ slot })!), Object.values(DUET_STARTER_KIT));

it('gives every older picture exactly the painted file that was ordered for it', () => {
  const slots = older.map(paintedSlot);
  slots.forEach((slot, i) => expect(ordered, older[i]).toContain(slot));
  expect(new Set(slots).size).toBe(older.length);
  // Nothing is ordered for a place that never asks for it.
  expect(ordered.filter(s => /^(icons|stages|projects|matchday)\//.test(s) && !slots.includes(s))).toEqual([]);
  const life = [...HOME_THINGS.map(t => `things/${t.id}`), ...BRANDS.map(b => `brands/${b.id}`)].sort();
  expect(ordered.filter(s => /^(things|brands)\//.test(s)).sort()).toEqual(life);
});
it('changes a picture only in Career World and only once it is painted', () => {
  const cup = tourCupArt('open')!, set = new Set(['icons/cup-open', 'world/ana', 'stages/stage-club-2']);
  expect(paintedArt(cup, set, true)).toBe('/assets/career-art/icons/cup-open.webp');
  expect(paintedArt(cup, set, false)).toBe(cup);
  expect(paintedArt(cup, new Set(), true)).toBe(cup);
  expect([worldFace('Ana', set, true), worldFace('Ana', set, false), worldFace('Teo', set, true)]).toEqual(['/assets/career-art/world/ana.webp', undefined, undefined]);
  expect([paintedProp('duck-1', new Set(['props/duck-1']), true), paintedProp('duck-1', new Set(), true)]).toEqual(['/assets/career-art/props/duck-1.webp', undefined]);
  expect([paintedLife('things', 'cat', new Set(['things/cat']), true), paintedLife('things', 'cat', new Set(['things/cat']), false), paintedLife('brands', 'muro', new Set(), true)]).toEqual(['/assets/career-art/things/cat.webp', undefined, undefined]);
  expect(paintedStageVars(set, true)).toEqual({ '--stage-club-2': 'url("/assets/career-art/stages/stage-club-2.webp")' });
});
it('lists only files that exist', () => {
  for (const slot of painted as string[]) expect(existsSync(`public/assets/career-art/${slot}.webp`), slot).toBe(true);
});
