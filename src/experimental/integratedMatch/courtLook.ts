import people from '../careerWorld/people.json';
import world from '../careerWorld/worldPeople.json';
import { careerWorldPage } from '../careerWorld/flag';
import type { CastVisualProfile } from './castIdentity';

/** Hair, skin and shirt of a player on court, the same as on the portrait: both are made from people.json (named rivals) and
 * worldPeople.json (the world ranking). `python3 scripts/antigravity/read-looks.py` takes the colours back from finished portraits. */
export interface CourtLook { readonly hair?: readonly number[]; readonly skin?: readonly number[]; readonly shirt?: readonly number[] }
type Bank = CastVisualProfile['baseBank'];

/** Partners keep their own teal shirt, as on the portrait. Mateo is the painted sheet itself. */
const PARTNERS: Readonly<Record<string, CourtLook>> = {
  sofia: { hair: [82, 52, 42], skin: [226, 160, 118] },
  lucas: { hair: [186, 140, 88], skin: [240, 186, 142] },
};
const lookOf = (name: string): CourtLook | undefined => {
  const p = (people as Record<string, CourtLook>)[name] ?? (world as Record<string, CourtLook>)[name];
  return p && { hair: p.hair!, skin: p.skin!, shirt: p.shirt! };
};
const firstName = (displayName: string) => displayName.trim().toLowerCase().split(/[\s·-]+/)[0] ?? '';

/** Colour only: silhouette, frames, anchors and stroke timing stay those of the profile's own bank. */
export function withCourtLook(profile: CastVisualProfile, displayName = profile.key, enabled = careerWorldPage()): CastVisualProfile {
  if (!enabled) return profile;
  if (profile.baseBank === 'mateo') {
    const look = PARTNERS[profile.key];
    return look ? { key: `look-${profile.key}`, baseBank: 'mateo', accentColor: profile.accentColor, look } : profile;
  }
  // A name without a profile of its own arrives with the profile of its place, so the name decides, not the profile.
  const name = firstName(displayName), key = lookOf(name) ? name : profile.key, look = lookOf(key);
  return look ? { ...profile, key: `look-${key}`, look } : profile;
}

/** Body of a world-ranking player in Career World: a woman or a man as in the portrait, never the same body twice in one pair. */
export function worldBank(displayName: string | undefined, slotId: string, enabled = careerWorldPage()): Exclude<Bank, 'mateo'> | undefined {
  const name = enabled && displayName ? firstName(displayName) : '';
  const sex = (world as Record<string, { sex: string }>)[name]?.sex ?? (NAMED_WOMEN.has(name) ? 'woman' : name in people ? 'man' : undefined);
  if (!sex) return undefined;
  const first = slotId === 'mia';
  return sex === 'woman' ? (first ? 'mia' : 'nora') : first ? 'sam' : 'leo';
}
const NAMED_WOMEN: ReadonlySet<string> = new Set(['nora', 'inez', 'lina', 'bea', 'camila', 'elena', 'nadia', 'valeria', 'jules', 'yara', 'alba', 'clara', 'helena', 'aya']);

/** Typical light of the painted hair and shirt of each bank, so a new colour keeps the painted shading. */
const LIGHT: Readonly<Record<Bank, readonly [hair: number, shirt: number]>> = { mia: [78, 96], leo: [44, 92], nora: [132, 104], sam: [46, 124], mateo: [38, 80] };
const SKIN_LIGHT = 158;

/** Bare skin: warm, and neither cloth nor hair. The caller asks for cloth and hair first. */
export const isSkin = (r: number, g: number, b: number): boolean => r >= 96 && g > r * 0.42 && g < r * 0.84 && b < g * 0.92 && b > r * 0.2;

/** 'hair', 'shirt' or neither (skin, trim, shorts, outline), judged by the bank's own palette; y runs 0 to 1 from the top. */
export function clothOrHair(bank: Bank, r: number, g: number, b: number, y: number): 'hair' | 'shirt' | undefined {
  const hi = Math.max(r, g, b);
  if (bank === 'mateo') return y < 0.13 && hi < 96 && r >= b ? 'hair' : undefined;
  if (bank === 'mia' || bank === 'leo') {
    if (r > g * 1.7 && b < r * 0.34 && r >= 88 && y > 0.15 && (y < 0.6 || y > 0.86)) return 'shirt';
    if (y >= 0.31) return undefined;
    return (bank === 'mia' ? r < 146 && g < r * 0.62 && b < r * 0.62 : hi < 92 && b >= r * 0.8) ? 'hair' : undefined;
  }
  if (bank === 'nora') {
    if (y > 0.15 && g >= r * 0.96 && g > b * 1.2 && hi >= 52) return 'shirt';
    if (y > 0.15 && y < 0.56 && g > r * 0.76 && r > 100 && b < r * 0.9) return 'shirt';
    return y < 0.27 && b < r * 0.46 && r > g * 1.18 && r >= 80 ? 'hair' : undefined;
  }
  const saturation = hi > 0 ? (hi - Math.min(r, g, b)) / hi : 0;
  if (y > 0.15 && hi >= 60 && ((g >= r * 1.02 && g >= b * 0.98 && saturation < 0.45) || (y < 0.56 && g > r * 1.12 && b > r * 1.05))) return 'shirt';
  return y < 0.29 && hi < 92 && b >= r * 0.8 ? 'hair' : undefined;
}

export function applyCourtLook(data: Uint8ClampedArray, height: number, bank: Bank, look: CourtLook): void {
  const row = data.length / height;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3]! < 180) continue;
    const r = data[i]!, g = data[i + 1]!, b = data[i + 2]!;
    const y = Math.floor(i / row) / height, part = clothOrHair(bank, r, g, b, y) ?? (y < 0.9 && isSkin(r, g, b) ? 'skin' : undefined);
    const to = part && look[part];
    if (!to) continue;
    const gain = Math.max(0.2, Math.min(1.5, (0.299 * r + 0.587 * g + 0.114 * b) / (part === 'skin' ? SKIN_LIGHT : LIGHT[bank][part === 'hair' ? 0 : 1])));
    for (let c = 0; c < 3; c++) {
      const tone = to[c]!;
      data[i + c] = Math.round(gain < 1 ? tone * gain : tone + (255 - tone) * (gain - 1) * 0.6);
    }
  }
}
