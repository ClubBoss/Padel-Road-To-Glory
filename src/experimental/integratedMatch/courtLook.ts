import people from '../careerWorld/people.json';
import { careerWorldPage } from '../careerWorld/flag';
import type { CastVisualProfile } from './castIdentity';

/** Hair and shirt of a rival on court, the same as on the portrait (scripts/career-art-faces.py reads the same file). */
export interface CourtLook { readonly hair: readonly number[]; readonly shirt: readonly number[] }
type RivalBank = Exclude<CastVisualProfile['baseBank'], 'mateo'>;

/** Colour only: silhouette, frames, anchors and stroke timing stay those of the profile's own bank. */
export function withCourtLook(profile: CastVisualProfile, enabled = careerWorldPage()): CastVisualProfile {
  const look = enabled && profile.baseBank !== 'mateo' ? (people as Record<string, CourtLook>)[profile.key] : undefined;
  return look ? { ...profile, key: `look-${profile.key}`, look: { hair: look.hair, shirt: look.shirt } } : profile;
}

/** Typical light of the painted hair and shirt of each bank, so a new colour keeps the painted shading. */
const LIGHT: Readonly<Record<RivalBank, readonly [hair: number, shirt: number]>> = { mia: [78, 96], leo: [44, 92], nora: [132, 104], sam: [46, 124] };

/** 'hair', 'shirt' or neither (skin, trim, shorts, outline), judged by the bank's own palette; y runs 0 to 1 from the top. */
export function clothOrHair(bank: RivalBank, r: number, g: number, b: number, y: number): 'hair' | 'shirt' | undefined {
  const hi = Math.max(r, g, b);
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

export function applyCourtLook(data: Uint8ClampedArray, height: number, bank: RivalBank, look: CourtLook): void {
  const row = data.length / height;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3]! < 180) continue;
    const r = data[i]!, g = data[i + 1]!, b = data[i + 2]!;
    const part = clothOrHair(bank, r, g, b, Math.floor(i / row) / height);
    if (!part) continue;
    const gain = Math.max(0.2, Math.min(1.5, (0.299 * r + 0.587 * g + 0.114 * b) / LIGHT[bank][part === 'hair' ? 0 : 1]));
    for (let c = 0; c < 3; c++) {
      const to = look[part][c]!;
      data[i + c] = Math.round(gain < 1 ? to * gain : to + (255 - to) * (gain - 1) * 0.6);
    }
  }
}
