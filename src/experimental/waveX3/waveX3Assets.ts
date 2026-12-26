import { careerWorldPage } from '../careerWorld/flag';
import { pairFaces } from '../careerWorld/careerArt';
import { worldFaces } from '../careerWorld/paintedArt';
import type { ArchiveLoadout, ArchiveSlot } from '../bplus/archive';
import { mapNativeArchiveToEquipmentLoadout } from '../integratedMatch/contract';
import { resolveEquipmentSlotArt } from '../waveX/waveXAssets';
import { COMPLETE_NORA_PORTRAIT } from '../waveX2/completePortraits';
import { VISUAL_WORLD_ARENA_PAIR_BUSTS } from '../visualWorld/visualWorldAssets';

/**
 * Wave X.3 bounded pilot presentation assets.
 *
 * Isolation guarantee:
 * - Never mutates PR98 (/career/live), PR99 (?ux=wave-x), or PR100 (?ux=wave-x2).
 * - Only pairs with verified canonical individual busts resolve to `busts`;
 *   every other pair resolves honestly to a neutral typographic `crest`.
 */

export interface ApprovedPairBusts {
  readonly a: string;
  readonly b: string;
  readonly thumbA: string;
  readonly thumbB: string;
  readonly nameA: string;
  readonly nameB: string;
  readonly mirrorSafe: boolean;
}

/** Career World has the same bust without the light ragged edge (scripts/career-art-edges.py). */
export const ALEX_X3_BUST = careerWorldPage() ? '/assets/career-art/faces/alex.webp' : '/assets/wave-x3/busts/bust-alex.webp';
export const ALEX_X3_BUST_THUMB = careerWorldPage() ? ALEX_X3_BUST : '/assets/wave-x3/busts/bust-alex-192.webp';

export const BOUND_X3_PAIR_BUSTS: Readonly<Record<string, ApprovedPairBusts>> = {
  'Mia & Leo': {
    a: '/assets/wave-x3/busts/bust-mia-leo-a.webp',
    b: '/assets/wave-x3/busts/bust-mia-leo-b.webp',
    thumbA: '/assets/wave-x3/busts/bust-mia-leo-a-192.webp',
    thumbB: '/assets/wave-x3/busts/bust-mia-leo-b-192.webp',
    nameA: 'Mia',
    nameB: 'Leo',
    mirrorSafe: true,
  },
};

const COMPLETE_X3_PAIR_BUSTS: Readonly<Record<string, ApprovedPairBusts>> = {
  'Nora & Sam': {
    a: COMPLETE_NORA_PORTRAIT,
    b: '/assets/max-art/sam.webp',
    thumbA: COMPLETE_NORA_PORTRAIT,
    thumbB: '/assets/max-art/sam.webp',
    nameA: 'Nora',
    nameB: 'Sam',
    mirrorSafe: false,
  },
};

const grandPortraitPairs = [
  ['Inez', 'Dani'], ['Camila', 'Diego'], ['Valeria', 'Tomas'], ['Helena', 'Marco'],
] as const;

const GRAND_PAIR_BUSTS: Readonly<Record<string, ApprovedPairBusts>> = Object.fromEntries(
  grandPortraitPairs.map(([nameA, nameB]) => {
    const a = '/assets/grand-art/' + nameA.toLowerCase() + '.webp';
    const b = '/assets/grand-art/' + nameB.toLowerCase() + '.webp';
    return [nameA + ' & ' + nameB, {a, b, thumbA: a, thumbB: b, nameA, nameB, mirrorSafe: false}];
  }),
);

const floorsRosterPairs = [
  ['Lina', 'Hugo'], ['Rafa', 'Bea'], ['Marcos', 'Elena'], ['Nadia', 'Victor'], ['Bruno', 'Alba'], ['Santi', 'Clara'],
] as const;
const FLOORS_PAIR_BUSTS: Readonly<Record<string, ApprovedPairBusts>> = Object.fromEntries(
  floorsRosterPairs.map(([nameA, nameB]) => {
    const source = (name: string) => name === 'Elena' ? '/assets/max-art/elena.webp'
      : '/assets/floors-art/' + name.toLowerCase() + '.webp';
    const a = source(nameA), b = source(nameB);
    return [nameA + ' & ' + nameB, { a, b, thumbA: a, thumbB: b, nameA, nameB, mirrorSafe: false }];
  }),
);

export type X3PairArt =
  | ({ readonly kind: 'busts' } & ApprovedPairBusts)
  | { readonly kind: 'crest'; readonly initials: string; readonly hue: number };

export function resolveX3PairArt(pairName: string, completePortraits = false, grandPortraits = false, floorsPortraits = false, arenaPortraits = false): X3PairArt {
  const own = careerWorldPage() ? pairFaces(pairName) : undefined;
  if (own) {
    const [nameA, nameB] = pairName.split(' & ') as [string, string];
    return { kind: 'busts', a: own[0], b: own[1], thumbA: own[0], thumbB: own[1], nameA, nameB, mirrorSafe: false };
  }
  const busts = BOUND_X3_PAIR_BUSTS[pairName] ?? (completePortraits ? COMPLETE_X3_PAIR_BUSTS[pairName] ?? (grandPortraits ? GRAND_PAIR_BUSTS[pairName] ?? (floorsPortraits ? FLOORS_PAIR_BUSTS[pairName] ?? (arenaPortraits ? VISUAL_WORLD_ARENA_PAIR_BUSTS[pairName] : undefined) : undefined) : undefined) : undefined);
  if (busts && busts.a && busts.b) {
    return { kind: 'busts', ...busts };
  }
  const met = careerWorldPage() ? worldFaces(pairName) : undefined;
  if (met) {
    const [nameA, nameB] = pairName.split(' & ') as [string, string];
    return { kind: 'busts', a: met[0], b: met[1], thumbA: met[0], thumbB: met[1], nameA, nameB, mirrorSafe: false };
  }
  const initials = pairName
    .split('&')
    .map(part => part.trim().charAt(0).toUpperCase())
    .filter(Boolean)
    .join('');
  let hash = 0;
  for (const ch of pairName) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return { kind: 'crest', initials: initials || '?', hue: hash % 360 };
}

/**
 * Pilot equipment slot icon resolver:
 * Maps actual supported visual equipment identities for the 3 representative pilot pixel-art icons
 * (Northglass racket, Backyard racket, Backyard jersey), falling back honestly to existing slot icons
 * for deferred slots/tiers while preserving COURT vs STATS disclosures.
 */
export function resolveX3EquipmentSlotArt(slot: ArchiveSlot, equippedId?: string): {
  readonly src: string;
  readonly pilotPixelArt: boolean;
} {
  if (slot === 'racket') {
    const visual = mapNativeArchiveToEquipmentLoadout({ racket: equippedId } as ArchiveLoadout).racket;
    if (visual === 'backyard') {
      return { src: '/assets/wave-x3/equipment/equip-backyard-racket.webp', pilotPixelArt: true };
    }
    if (visual === 'northglass') {
      return { src: '/assets/wave-x3/equipment/equip-northglass-racket.webp', pilotPixelArt: true };
    }
  }
  if (slot === 'jersey' && equippedId?.startsWith('1:')) {
    return { src: '/assets/wave-x3/equipment/equip-backyard-jersey.webp', pilotPixelArt: true };
  }
  return { src: resolveEquipmentSlotArt(slot, equippedId), pilotPixelArt: false };
}
