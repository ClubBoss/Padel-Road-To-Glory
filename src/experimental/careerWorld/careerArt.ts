/**
 * Career World art slots. Drop a picture under public/assets/career-art/ and add one line here: every screen that shows
 * this face or item in Career World then uses it. The gear is drawn by scripts/career-art-gear.py; an empty
 * table keeps the older art. Brief: docs/art-brief-career-world.md.
 */
/** One rival, by first name: '/assets/career-art/faces/nora.webp'. Used once both players of a pair have one. */
export const FACE_ART: Readonly<Record<string, string>> = {};
/** One item, by model id ('3:racket:epic:drive', '2:jersey:rare') or by family without rarity ('3:racket:drive', '2:jersey'). */
export const GEAR_ART: Readonly<Record<string, string>> = Object.fromEntries([1, 2, 3, 4].flatMap(series =>
  ['racket:drive', 'racket:precision', 'jersey', 'overgrip', 'wristband', 'shoes', 'shorts'].map(kind =>
    [`${series}:${kind}`, `/assets/career-art/gear/${series}-${kind.replace(':', '-')}.webp`])));

export const gearArt = (id: string, table: Readonly<Record<string, string>> = GEAR_ART): string | undefined => {
  const [tier, slot, , role] = id.split(':');
  return table[id] ?? table[[tier, slot, role].filter(Boolean).join(':')];
};
export const pairFaces = (pair: string, table: Readonly<Record<string, string>> = FACE_ART): readonly [string, string] | undefined => {
  const [a, b] = pair.split(' & ').map(name => table[name]);
  return a && b ? [a, b] : undefined;
};
