import painted from './painted.json';
import { FACE_ART } from './careerArt';
import { careerWorldPage } from './flag';

/**
 * The painted set of Career World. painted.json names the pictures that have arrived in public/assets/career-art/
 * (written by `python3 scripts/antigravity/cut-art.py list`, whole families only, so one screen never mixes two styles).
 * Everything else keeps the older picture, and so does every page outside Career World.
 */
const ROOT = '/assets/career-art/';
const REWARDS = '/assets/visual-world/rewards/', DUET = '/assets/duet-visual-excellence/';
const RULES: readonly (readonly [RegExp, string])[] = [
  [new RegExp(`^${REWARDS}((?:chest|trophy|cup|league)-[\\w-]+)\\.webp$`), 'icons/$1'],
  [/^\/assets\/visual-world\/home\/(\w+)\.webp$/, 'icons/home-$1'],
  [/^\/assets\/visual-world\/(stages|projects)\/([\w-]+)\.webp$/, '$1/$2'],
  [/^\/assets\/(?:wave-x8|duet-visual-excellence)\/career\/(medal-\w+)-cup\.webp$/, 'icons/$1'],
  [new RegExp(`^${DUET}matchday/matchday-([\\w-]+)\\.webp$`), 'matchday/$1'],
  [new RegExp(`^${DUET}matchday/(municipal-club)-original-study\\.svg$`), 'matchday/$1'],
  [/^\/assets\/wave-x\/portrait-(mateo|sofia|lucas)\.webp$/, 'faces/$1'],
  [/^\/assets\/wave-x8\/busts\/bust-(mateo)-192\.webp$/, 'faces/$1'],
  [/^\/assets\/(?:wave-x3\/equipment\/equip-northglass|wave-x8\/equipment\/equip-(?:starter|cream|navy))-(racket|jersey|overgrip|wristband)\.webp$/, 'icons/kit-$1'],
  [/^\/assets\/duet-visual-excellence\/kit\/equip-starter-(shorts|shoes)\.webp$/, 'icons/kit-$1'],
];
const EMBLEMS = ['municipal-club', 'regional-clay-circuit', 'coastal-masters', 'champions-arena'];

/** The slot of an older picture inside career-art, whether or not it is painted yet. */
export function paintedSlot(older: string): string | undefined {
  const club = EMBLEMS.findIndex(name => older.endsWith(`/career/emblem-${name}.webp`));
  if (club >= 0) return `icons/emblem-club-${club}`;
  for (const [rule, slot] of RULES) if (rule.test(older)) return older.replace(rule, slot);
  return undefined;
}

const ready: ReadonlySet<string> = new Set(painted);
/** The painted picture in place of an older one, once it exists. */
export function paintedArt(older: string, set: ReadonlySet<string> = ready, on = careerWorldPage()): string {
  const slot = on ? paintedSlot(older) : undefined;
  return slot && set.has(slot) ? `${ROOT}${slot}.webp` : older;
}
/** A face for a pair of the world table that has no portrait of its own. */
export function worldFace(name: string, set: ReadonlySet<string> = ready, on = careerWorldPage()): string | undefined {
  const slot = `world/${name.toLowerCase()}`;
  return on && set.has(slot) ? `${ROOT}${slot}.webp` : undefined;
}
/** Both faces of a pair of the world, when each has one. */
export function worldFaces(pair: string): readonly [string, string] | undefined {
  const [a, b] = pair.split(' & ').map(name => worldFace(name) ?? (careerWorldPage() ? FACE_ART[name] : undefined));
  return a && b ? [a, b] : undefined;
}
/** A keepsake of the story, drawn in code until its picture exists. */
export function paintedProp(name: string, set: ReadonlySet<string> = ready, on = careerWorldPage()): string | undefined {
  return on && set.has(`props/${name}`) ? `${ROOT}props/${name}.webp` : undefined;
}
/** A thing for the home or a sponsor's sign, drawn in code until its picture exists. */
export function paintedLife(kind: 'things' | 'brands', id: string, set: ReadonlySet<string> = ready, on = careerWorldPage()): string | undefined {
  return on && set.has(`${kind}/${id}`) ? `${ROOT}${kind}/${id}.webp` : undefined;
}
/** Style sheets cannot call paintedArt, so they read the four club stages from the page. */
export function paintedStageVars(set: ReadonlySet<string> = ready, on = careerWorldPage()): Record<string, string> {
  return Object.fromEntries([0, 1, 2, 3].flatMap(club => {
    const older = `/assets/visual-world/stages/stage-club-${club}.webp`, now = paintedArt(older, set, on);
    return now === older ? [] : [[`--stage-club-${club}`, `url("${now}")`]];
  }));
}
if (typeof document !== 'undefined') for (const [name, value] of Object.entries(paintedStageVars())) document.documentElement.style.setProperty(name, value);
