import { existsSync } from 'node:fs';
import { expect, it } from 'vitest';
import { archiveModelsFor } from '../bplus/archive';
import { AWARD_SHELVES, awardArt, BAKERY, chapterPlace, FACE_ART, GIRL_FACE, GEAR_ART, gearArt, pairFaces, STORY_FACE } from './careerArt';

it('finds an item by model, then by family, and a pair only when both faces exist', () => {
  const gear = { '3:racket:epic:drive': 'exact', '3:racket:drive': 'family', '2:jersey': 'shirt' };
  expect(['3:racket:epic:drive', '3:racket:rare:drive', '3:racket:rare:precision', '2:jersey:common'].map(id => gearArt(id, gear))).toEqual(['exact', 'family', undefined, 'shirt']);
  expect(pairFaces('Nora & Sam', { Nora: 'n' })).toBeUndefined();
  expect(pairFaces('Nora & Sam', { Nora: 'n', Sam: 's' })).toEqual(['n', 's']);
});
it('names only real items and files that exist', () => {
  const ids = archiveModelsFor({ racketRolesV1: 1 } as Parameters<typeof archiveModelsFor>[0]).map(m => m.id);
  const known = new Set([...ids, ...ids.map(id => { const [tier, slot, , role] = id.split(':'); return [tier, slot, role].filter(Boolean).join(':'); })]);
  for (const id of Object.keys(GEAR_ART)) expect(known.has(id), id).toBe(true);
  for (const src of [...Object.values(GEAR_ART), ...Object.values(FACE_ART), GIRL_FACE, BAKERY, ...Object.values(STORY_FACE), ...AWARD_SHELVES.map(awardArt), ...[7, 8, 9, 10, 11].map(id => chapterPlace(id)!)]) expect(existsSync('public' + src), src).toBe(true);
});
it('draws every item a player can own', () => {
  for (const { id } of archiveModelsFor({ racketRolesV1: 1 } as Parameters<typeof archiveModelsFor>[0])) expect(gearArt(id), id).toBeTruthy();
  expect(new Set(Object.values(GEAR_ART)).size).toBe(28);
});
