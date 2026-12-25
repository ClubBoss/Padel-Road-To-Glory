/**
 * Career World art slots. Drop a picture under public/assets/career-art/ and add one line here: every screen that shows
 * this face or item in Career World then uses it. Drawn by scripts/career-art-faces.py and
 * scripts/career-art-gear.py; an empty table keeps the older art. Brief: docs/art-brief-career-world.md.
 */
import { careerWorldPage } from './flag';

/** One rival, by first name: '/assets/career-art/faces/nora.webp'. Used once both players of a pair have one. */
export const FACE_ART: Readonly<Record<string, string>> = Object.fromEntries((
  'Mia Leo Nora Sam Inez Dani Lina Hugo Rafa Bea Camila Diego Marcos Elena Nadia Victor Valeria Tomas Jules Ren Yara Noa Bruno Alba ' +
  'Santi Clara Helena Marco Aya Emil').split(' ').map(name => [name, `/assets/career-art/faces/${name.toLowerCase()}.webp`]));
/** One item, by model id ('3:racket:epic:drive', '2:jersey:rare') or by family without rarity ('3:racket:drive', '2:jersey'). */
export const GEAR_ART: Readonly<Record<string, string>> = Object.fromEntries([1, 2, 3, 4].flatMap(series =>
  ['racket:drive', 'racket:precision', 'jersey', 'overgrip', 'wristband', 'shoes', 'shorts'].map(kind =>
    [`${series}:${kind}`, `/assets/career-art/gear/${series}-${kind.replace(':', '-')}.webp`])));

/** The emblem of an awards shelf and the place of a second-book chapter. A new drawing replaces the file of the same name. */
export const AWARD_SHELVES = ['character', 'tactics', 'team', 'clubs', 'rivals', 'lessons', 'partners', 'defence', 'arena', 'tours', 'cups', 'collection', 'home', 'projects', 'clips'] as const;
export const awardArt = (shelf: (typeof AWARD_SHELVES)[number]): string => `/assets/career-art/awards/${shelf}.webp`;
export const chapterPlace = (id: number): string | undefined => id >= 7 && id <= 11 ? `/assets/career-art/scenes/chapter-${id + 1}.webp` : undefined;
/** People and places that exist only in the story. */
export const STORY_FACE = { rosa: '/assets/career-art/faces/rosa.webp', maestro: '/assets/career-art/faces/maestro.webp' } as const;
export const BAKERY = '/assets/career-art/scenes/bakery.webp';
export const GIRL_FACE = '/assets/career-art/faces/girl.webp';

export const gearArt = (id: string, table: Readonly<Record<string, string>> = GEAR_ART): string | undefined => {
  const [tier, slot, , role] = id.split(':');
  return table[id] ?? table[[tier, slot, role].filter(Boolean).join(':')];
};
/** One face of a rival wherever a screen names a single person; the older picture outside Career World. */
export const faceArt = (name: string, older: string): string => (careerWorldPage() ? FACE_ART[name] : undefined) ?? older;
export const pairFaces = (pair: string, table: Readonly<Record<string, string>> = FACE_ART): readonly [string, string] | undefined => {
  const [a, b] = pair.split(' & ').map(name => table[name]);
  return a && b ? [a, b] : undefined;
};
