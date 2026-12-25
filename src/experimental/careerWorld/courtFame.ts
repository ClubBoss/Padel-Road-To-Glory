/**
 * Fame that is seen from the court: more people behind the glass and banners with the player's own name. Picture only. The career
 * sets it from titles and reputation, the court reads it; no tick, result, fan or price depends on it.
 */
export type CourtFame = Readonly<{ name: string; /** 0 for nobody, 4 for the champion of all clubs, 11 for a living legend. */ level: number }>;
const NOBODY: CourtFame = { name: '', level: 0 };
let fame = NOBODY;
export const bringFans = (next: CourtFame | undefined) => { fame = next ?? NOBODY; };
export const courtFame = () => fame;
/** Club titles first, then every reputation rank. */
export const fameLevel = (titles: number, rank: number) => Math.min(4, Math.max(0, titles)) + Math.max(0, rank);

const FULL = [14, 14] as const;
/** Seats taken: a known name fills a small hall as well. Never fewer people than the club has on its own. */
export function seatsFor(own: readonly [front: number, back: number], level: number): readonly [number, number] {
  return [Math.max(own[0], Math.min(FULL[0], own[0] + Math.floor(level / 2))), Math.max(own[1], Math.min(FULL[1], own[1] + level))];
}
/** Banners by fame. The first one hangs from the first club title on. */
export const bannerCount = (level: number) => level < 1 ? 0 : level < 4 ? 1 : level < 7 ? 2 : 3;

/** Size in units of the hall artwork. */
const HIGH = 25, SHARP = 3, LETTER = 11.5;
const CLOTH = [['#f3ead6', '#7c2440'], ['#7c2440', '#fff2dc'], ['#28306b', '#f3ead6']] as const;
export const bannerWidth = (name: string) => Math.round(Math.min(150, 30 + name.length * LETTER));
/** Which of the five panes of glass carry a banner; a long name covers a post, so it hangs only where it stays clear of the next. */
const PANES = [[], [2], [1, 3], [0, 2, 4]] as const;
/** Middles of the banners in the panes between `edges` (left side, posts, right side). */
export function bannerSpots(name: string, level: number, edges: readonly number[]): readonly number[] {
  if (!name) return [];
  const wide = bannerWidth(name) > 78, n = wide ? Math.min(1, bannerCount(level)) : bannerCount(level);
  return PANES[n]!.map(i => (edges[i]! + edges[i + 1]!) / 2);
}
const made = new Map<string, HTMLCanvasElement>();
/** One painted sheet, drawn once a name and colour. */
export function bannerCloth(name: string, look: number): HTMLCanvasElement | undefined {
  const key = `${look % CLOTH.length}:${name}`, old = made.get(key);
  if (old) return old;
  const sheet = document.createElement('canvas'), w = bannerWidth(name), c = sheet.getContext('2d'), [cloth, ink] = CLOTH[look % CLOTH.length]!;
  if (!c) return undefined;
  sheet.width = w * SHARP; sheet.height = HIGH * SHARP; c.scale(SHARP, SHARP);
  c.fillStyle = '#1a1420'; c.fillRect(0, 0, w, HIGH); c.fillStyle = cloth; c.fillRect(1.5, 1.5, w - 3, HIGH - 3);
  c.fillStyle = 'rgba(20, 20, 40, .16)'; c.fillRect(1.5, HIGH - 5, w - 3, 3.5);
  c.fillStyle = ink; c.font = '800 17px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(name.toLocaleUpperCase('en-US'), w / 2, HIGH / 2 + .5, w - 12);
  if (made.size > 12) made.clear();
  made.set(key, sheet);
  return sheet;
}
export const BANNER_HIGH = HIGH;
