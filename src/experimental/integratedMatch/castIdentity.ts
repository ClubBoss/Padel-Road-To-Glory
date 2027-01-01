import type { AthleteIdentityId, HeroKitColor, PresentationActorState } from './contract';
import { applyCourtLook, withCourtLook, worldBank, type CourtLook } from './courtLook';
import type { PadelSpritePack, ProcessedSprite } from './spriteAtlas';

export interface CastVisualProfile {
  readonly key: string;
  /** Which authored sprite sheet provides the right-handed silhouette and motion phases. */
  readonly baseBank: Exclude<AthleteIdentityId, 'alex' | 'unknown'>;
  /** Coordinated jersey/kit RGB target applied only to garment pixels (undefined = unmodified canonical sheet). */
  readonly kitTintRgb?: readonly [number, number, number];
  /** Blend factor [0..1] preserving shading luminance and crisp dark outlines. */
  readonly kitTintStrength?: number;
  /** Nameplate rim accent color matching the athlete's team/club identity. */
  readonly accentColor: string;
  /** Career World: hair and shirt of the painted portrait instead of the kit tint. */
  readonly look?: CourtLook;
}

type KitTint = Pick<CastVisualProfile, 'key' | 'kitTintRgb' | 'kitTintStrength'> & Partial<Pick<CastVisualProfile, 'look' | 'baseBank'>>;
const HERO_KIT_TINTS: Readonly<Record<Exclude<HeroKitColor, 'original'>, KitTint>> = {
  tide: { key: 'hero-tide', kitTintRgb: [72, 197, 216], kitTintStrength: 0.8 },
  sunset: { key: 'hero-sunset', kitTintRgb: [239, 159, 91], kitTintStrength: 0.8 },
};
export function heroKitTint(actor: Pick<PresentationActorState, 'id' | 'isHero' | 'heroKitColor'>): KitTint | undefined {
  return actor.id === 'alex' && actor.isHero && actor.heroKitColor ? HERO_KIT_TINTS[actor.heroKitColor] : undefined;
}

const CAST_PROFILES: Readonly<Record<string, CastVisualProfile>> = {
  // Canonical near-side partner
  mateo: { key: 'mateo', baseBank: 'mateo', accentColor: 'rgba(116, 212, 206, 0.78)' },
  // Extended near-side partners (distinct kits on rear-facing athletic silhouette)
  sofia: {
    key: 'sofia',
    baseBank: 'mateo',
    kitTintRgb: [204, 86, 108],
    kitTintStrength: 0.62,
    accentColor: 'rgba(242, 146, 168, 0.82)',
  },
  lucas: {
    key: 'lucas',
    baseBank: 'mateo',
    kitTintRgb: [68, 126, 212],
    kitTintStrength: 0.62,
    accentColor: 'rgba(134, 186, 248, 0.82)',
  },

  // Frontier 1 · Municipal Club (canonical + club champions)
  mia: { key: 'mia', baseBank: 'mia', accentColor: 'rgba(232, 134, 86, 0.74)' },
  leo: { key: 'leo', baseBank: 'leo', accentColor: 'rgba(232, 134, 86, 0.74)' },
  nora: { key: 'nora', baseBank: 'nora', accentColor: 'rgba(210, 184, 122, 0.78)' },
  sam: { key: 'sam', baseBank: 'sam', accentColor: 'rgba(168, 204, 166, 0.78)' },
  inez: {
    key: 'inez',
    baseBank: 'mia',
    kitTintRgb: [176, 46, 74],
    kitTintStrength: 0.64,
    accentColor: 'rgba(242, 126, 148, 0.82)',
  },
  dani: {
    key: 'dani',
    baseBank: 'leo',
    kitTintRgb: [176, 46, 74],
    kitTintStrength: 0.64,
    accentColor: 'rgba(242, 126, 148, 0.82)',
  },

  // Frontier 2 · Regional Clay Circuit
  lina: {
    key: 'lina',
    baseBank: 'nora',
    kitTintRgb: [196, 94, 52],
    kitTintStrength: 0.62,
    accentColor: 'rgba(240, 158, 112, 0.82)',
  },
  hugo: {
    key: 'hugo',
    baseBank: 'sam',
    kitTintRgb: [196, 94, 52],
    kitTintStrength: 0.62,
    accentColor: 'rgba(240, 158, 112, 0.82)',
  },
  rafa: {
    key: 'rafa',
    baseBank: 'leo',
    kitTintRgb: [204, 148, 48],
    kitTintStrength: 0.62,
    accentColor: 'rgba(244, 200, 110, 0.82)',
  },
  bea: {
    key: 'bea',
    baseBank: 'mia',
    kitTintRgb: [204, 148, 48],
    kitTintStrength: 0.62,
    accentColor: 'rgba(244, 200, 110, 0.82)',
  },
  camila: {
    key: 'camila',
    baseBank: 'mia',
    kitTintRgb: [164, 72, 46],
    kitTintStrength: 0.65,
    accentColor: 'rgba(238, 144, 108, 0.85)',
  },
  diego: {
    key: 'diego',
    baseBank: 'sam',
    kitTintRgb: [164, 72, 46],
    kitTintStrength: 0.65,
    accentColor: 'rgba(238, 144, 108, 0.85)',
  },

  // Frontier 3 · Coastal Masters
  marcos: {
    key: 'marcos',
    baseBank: 'leo',
    kitTintRgb: [46, 138, 198],
    kitTintStrength: 0.64,
    accentColor: 'rgba(126, 202, 246, 0.82)',
  },
  elena: {
    key: 'elena',
    baseBank: 'nora',
    kitTintRgb: [46, 138, 198],
    kitTintStrength: 0.64,
    accentColor: 'rgba(126, 202, 246, 0.82)',
  },
  nadia: {
    key: 'nadia',
    baseBank: 'mia',
    kitTintRgb: [132, 68, 166],
    kitTintStrength: 0.64,
    accentColor: 'rgba(206, 152, 238, 0.82)',
  },
  victor: {
    key: 'victor',
    baseBank: 'sam',
    kitTintRgb: [132, 68, 166],
    kitTintStrength: 0.64,
    accentColor: 'rgba(206, 152, 238, 0.82)',
  },
  valeria: {
    key: 'valeria',
    baseBank: 'nora',
    kitTintRgb: [36, 148, 144],
    kitTintStrength: 0.66,
    accentColor: 'rgba(122, 224, 218, 0.86)',
  },
  tomas: {
    key: 'tomas',
    baseBank: 'leo',
    kitTintRgb: [36, 148, 144],
    kitTintStrength: 0.66,
    accentColor: 'rgba(122, 224, 218, 0.86)',
  },

  // Frontier 4 · Champions Arena
  bruno: {
    key: 'bruno',
    baseBank: 'sam',
    kitTintRgb: [42, 126, 82],
    kitTintStrength: 0.66,
    accentColor: 'rgba(130, 218, 164, 0.84)',
  },
  alba: {
    key: 'alba',
    baseBank: 'mia',
    kitTintRgb: [42, 126, 82],
    kitTintStrength: 0.66,
    accentColor: 'rgba(130, 218, 164, 0.84)',
  },
  santi: {
    key: 'santi',
    baseBank: 'leo',
    kitTintRgb: [96, 82, 184],
    kitTintStrength: 0.66,
    accentColor: 'rgba(176, 166, 246, 0.84)',
  },
  clara: {
    key: 'clara',
    baseBank: 'nora',
    kitTintRgb: [96, 82, 184],
    kitTintStrength: 0.66,
    accentColor: 'rgba(176, 166, 246, 0.84)',
  },
  helena: {
    key: 'helena',
    baseBank: 'mia',
    kitTintRgb: [194, 150, 56],
    kitTintStrength: 0.68,
    accentColor: 'rgba(248, 214, 124, 0.90)',
  },
  marco: {
    key: 'marco',
    baseBank: 'leo',
    kitTintRgb: [194, 150, 56],
    kitTintStrength: 0.68,
    accentColor: 'rgba(248, 214, 124, 0.90)',
  },
};

const RU_FIRST_NAME_MAP: Readonly<Record<string, string>> = {
  'матео': 'mateo',
  'софия': 'sofia',
  'лукас': 'lucas',
  'мия': 'mia',
  'лео': 'leo',
  'нора': 'nora',
  'сэм': 'sam',
  'инес': 'inez',
  'дани': 'dani',
  'лина': 'lina',
  'уго': 'hugo',
  'рафа': 'rafa',
  'беа': 'bea',
  'камила': 'camila',
  'диего': 'diego',
  'маркос': 'marcos',
  'елена': 'elena',
  'надя': 'nadia',
  'виктор': 'victor',
  'валерия': 'valeria',
  'томас': 'tomas',
  'бруно': 'bruno',
  'альба': 'alba',
  'санти': 'santi',
  'клара': 'clara',
  'хелена': 'helena',
  'марко': 'marco',
};

function firstNameKey(displayName: string): string {
  const token = displayName.trim().toLowerCase().split(/[\s·-]+/)[0] ?? '';
  return RU_FIRST_NAME_MAP[token] ?? token;
}

/**
 * Resolves a deterministic, distinct visual identity for any named partner or opponent.
 * Canonical actors (`alex`, `mateo`, `mia`, `leo`, `nora`, `sam`) keep their exact unmodified art;
 * extended roster athletes get distinct paired silhouettes and coordinated kit palettes.
 */
export function resolveCastVisualProfile(
  displayName: string,
  team: 'near' | 'far',
  slotId?: string,
): CastVisualProfile {
  const key = firstNameKey(displayName);
  const matched = CAST_PROFILES[key];
  if (matched) {
    // Guard against far-side base bank accidentally being used on near side or vice versa.
    if (team === 'near' && matched.baseBank !== 'mateo') {
      return { ...matched, baseBank: 'mateo' };
    }
    if (team === 'far' && matched.baseBank === 'mateo') {
      return { ...matched, baseBank: slotId === 'mia' ? 'mia' : 'leo' };
    }
    return matched;
  }
  if (team === 'near') {
    return CAST_PROFILES.mateo!;
  }
  // Never clone two identical Leos for an unnamed far pair: slot 'mia' uses mia silhouette, 'leo' uses leo.
  return slotId === 'mia' ? CAST_PROFILES.mia! : CAST_PROFILES.leo!;
}

export function castBankFromPack(pack: PadelSpritePack, baseBank: CastVisualProfile['baseBank']) {
  switch (baseBank) {
    case 'mateo': return pack.mateo;
    case 'mia': return pack.mia;
    case 'leo': return pack.leo;
    case 'nora': return pack.nora;
    case 'sam': return pack.sam;
  }
}

/** Three already-authored garment tints, with distinct slot silhouettes. This
 * describes an anonymous fictional player's sporting style, not named likeness. */
export function resolveGeneratedCastVisualProfile(style:'power'|'agility'|'control',slotId:string,displayName?:string):CastVisualProfile {
  const source=style==='power'?CAST_PROFILES.rafa!:style==='agility'?CAST_PROFILES.lina!:CAST_PROFILES.sofia!;
  const plain:CastVisualProfile={...source,key:`generated-${style}-${slotId==='mia'?'a':'b'}`,baseBank:slotId==='mia'?'mia':'leo'};
  // Career World shows this pair in the ranking with portraits, so the court follows the names.
  const bank=worldBank(displayName,slotId);
  return bank?withCourtLook({...plain,baseBank:bank},displayName):plain;
}
export function castNameplateAccent(actor: Pick<PresentationActorState, 'displayName' | 'team' | 'id' | 'isHero'|'generatedCast'>): string {
  if (actor.isHero) return 'rgba(244, 200, 122, 0.92)';
  if(actor.generatedCast&&actor.team==='far')return resolveGeneratedCastVisualProfile(actor.generatedCast.style,actor.id).accentColor;
  return resolveCastVisualProfile(actor.displayName, actor.team, actor.id).accentColor;
}

/** Keep the YOU tag and court legibility for a player-authored long name.
 * Default actor nameplates (and ARIA labels) still have their existing text. */
/** Court-only identity cue. The profile name remains available elsewhere. */
export const courtActorLabel=(name:string,hero:boolean,locale:'en'|'ru')=>hero?(locale==='ru'?'ВЫ':'YOU'):name;

export function compactHeroNameplate(name: string, youTag: string, width: number, measure: (text: string) => number): string {
  const suffix = ' · ' + youTag;
  const full = name + suffix;
  if (measure(full) <= width) return full;
  const glyphs = Array.from(name);
  while (glyphs.length && measure(glyphs.join('').trimEnd() + '…' + suffix) > width) glyphs.pop();
  return glyphs.length ? glyphs.join('').trimEnd() + '…' + suffix : youTag;
}

function isLikelySkinTone(r: number, g: number, b: number): boolean {
  return r > 125 && g > 72 && b > 48 && r > g + 14 && g > b + 6 && r - b < 135;
}

/**
 * Pixel-faithful torso/jersey palette adaptation for extended cast sprites.
 * Recolors only mid-body garment pixels while preserving dark outlines, skin tones,
 * head/hair (top 24%), and shoes/legs (bottom 28%). Cached per (sprite, profileKey).
 */
export function getCastTintedSprite(
  cache: WeakMap<ProcessedSprite, Map<string, HTMLCanvasElement>>,
  sprite: ProcessedSprite,
  profile: KitTint,
): HTMLCanvasElement {
  if ((!profile.look && (!profile.kitTintRgb || !profile.kitTintStrength)) || typeof document === 'undefined') {
    return sprite.canvas;
  }
  let byKey = cache.get(sprite);
  if (!byKey) {
    byKey = new Map();
    cache.set(sprite, byKey);
  }
  const existing = byKey.get(profile.key);
  if (existing) return existing;

  const w = sprite.canvas.width;
  const h = sprite.canvas.height;
  if (w <= 0 || h <= 0) return sprite.canvas;

  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d');
  if (!ctx) return sprite.canvas;

  ctx.drawImage(sprite.canvas, 0, 0);
  try {
    const img = ctx.getImageData(0, 0, w, h);
    const data = img.data;
    if (profile.look && profile.baseBank) {
      applyCourtLook(data, h, profile.baseBank, profile.look);
      ctx.putImageData(img, 0, 0);
      byKey.set(profile.key, out);
      return out;
    }
    const [tr, tg, tb] = profile.kitTintRgb!;
    const strength = profile.kitTintStrength!;
    const yStart = Math.floor(h * 0.23);
    const yEnd = Math.ceil(h * 0.72);

    for (let y = yStart; y < yEnd; y++) {
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        const a = data[idx + 3]!;
        if (a < 180) continue;
        const r = data[idx]!;
        const g = data[idx + 1]!;
        const b = data[idx + 2]!;
        const maxC = Math.max(r, g, b);
        const minC = Math.min(r, g, b);
        // Preserve crisp dark pixel-art outlines and near-black shorts/shadows
        if (maxC < 48) continue;
        // Preserve warm skin tones on arms/neck
        if (isLikelySkinTone(r, g, b)) continue;
        // Tint garment fabric (colored jersey or mid-bright athletic shirt), retaining pixel shading luminance
        const sat = maxC > 0 ? (maxC - minC) / maxC : 0;
        const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        if (sat < 0.14 && lum < 0.42) continue;
        const shade = Math.max(0.45, Math.min(1.22, lum * 1.35));
        data[idx] = Math.min(255, Math.round(r * (1 - strength) + tr * shade * strength));
        data[idx + 1] = Math.min(255, Math.round(g * (1 - strength) + tg * shade * strength));
        data[idx + 2] = Math.min(255, Math.round(b * (1 - strength) + tb * shade * strength));
      }
    }
    ctx.putImageData(img, 0, 0);
  } catch {
    // Headless mocks without pixel readback keep the base sprite cleanly.
  }

  byKey.set(profile.key, out);
  return out;
}
