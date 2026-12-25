/** The player's own hair and skin. Colour only: silhouette, frames, anchors and timing never change, and nothing goes into the save.
 * The choice lives beside the profile name, one per career on this device. */
export const HERO_SKIN = { fair: [246, 205, 176], light: undefined, tan: [198, 134, 88], brown: [150, 95, 62], deep: [98, 62, 46] } as const;
export const HERO_HAIR = { black: [44, 38, 44], brown: undefined, blond: [214, 168, 92], red: [178, 74, 36], silver: [176, 180, 188], teal: [48, 158, 164] } as const;
export type HeroSkin = keyof typeof HERO_SKIN;
export type HeroHair = keyof typeof HERO_HAIR;
export interface HeroLook { readonly skin: HeroSkin; readonly hair: HeroHair }
/** The painted hero. An untouched career looks exactly as it always did. */
export const PAINTED: HeroLook = { skin: 'light', hair: 'brown' };
/** What a swatch shows for a colour that the art already has. */
export const PAINTED_SWATCH = { skin: [232, 158, 106], hair: [122, 66, 40] } as const;

export const lookId = (look: HeroLook): string => `${look.skin}-${look.hair}`;
export const isPainted = (look: HeroLook | undefined): boolean => !look || lookId(look) === lookId(PAINTED);

export function parseHeroLook(raw: string | null | undefined): HeroLook | undefined {
  const [skin, hair, rest] = (raw ?? '').split('-');
  return rest === undefined && skin && hair && Object.hasOwn(HERO_SKIN, skin) && Object.hasOwn(HERO_HAIR, hair)
    ? { skin: skin as HeroSkin, hair: hair as HeroHair } : undefined;
}

export function heroLookKey(namespace: string | undefined, career: number): string | undefined {
  if (!namespace || !Number.isSafeInteger(career) || career <= 0) return;
  return 'padel:athlete-look:v1:' + JSON.stringify([namespace, career]);
}

/** Undefined means that the player has never chosen; the painted look can be a choice too. */
export function readHeroLook(key?: string, storage?: Pick<Storage, 'getItem'>): HeroLook | undefined {
  if (!key) return;
  try { return parseHeroLook((storage ?? window.localStorage).getItem(key)); } catch { return; }
}

export function writeHeroLook(key: string, look: HeroLook, storage?: Pick<Storage, 'setItem'>): boolean {
  try { (storage ?? window.localStorage).setItem(key, lookId(look)); return true; } catch { return false; }
}

export const HAIR = 1, SKIN = 2;
const light = (d: Uint8ClampedArray, i: number) => 0.299 * d[i]! + 0.587 * d[i + 1]! + 0.114 * d[i + 2]!;

/** Paints the marked pixels in the new colours and keeps the painted light: each pixel stays as much lighter or darker than its part's middle tone as it was. */
export function paintLook(data: Uint8ClampedArray, parts: Uint8Array, look: HeroLook): void {
  for (const [part, to] of [[HAIR, HERO_HAIR[look.hair]], [SKIN, HERO_SKIN[look.skin]]] as const) {
    if (!to) continue;
    const seen = new Uint32Array(256);
    let count = 0;
    for (let p = 0; p < parts.length; p++) if (parts[p] === part) { seen[Math.round(light(data, p * 4))]!++; count++; }
    if (!count) continue;
    let middle = 0;
    for (let below = seen[0]!; below * 2 < count; below += seen[++middle]!);
    for (let p = 0; p < parts.length; p++) {
      if (parts[p] !== part) continue;
      const i = p * 4, gain = light(data, i) / Math.max(1, middle);
      for (let c = 0; c < 3; c++) data[i + c] = Math.round(gain < 1 ? to[c]! * gain : to[c]! + (255 - to[c]!) * (gain - 1) * 0.5);
    }
  }
}
