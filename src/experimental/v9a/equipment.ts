import { EQUIPMENT_CATALOG } from '../../content/catalogs/gameCatalog';
import type { PrimaryAxes, RacketSpecs } from '../../core/types';
import type { DeltaState } from '../w19/deltaEngine';

export const CLUB_FRAMES = {
  'club-touch': { name: ['Brisa Club Touch', 'Бриса Контроль'], profile: 'control', rarity: 'uncommon', visualStyle: 'light_control',
    axes: { power: -0.35, agility: 0.2, control: 0.5 } },
  'club-drive': { name: ['Martillo Club Drive', 'Мартильо Атака'], profile: 'attack', rarity: 'uncommon', visualStyle: 'heavy_power',
    axes: { power: 0.55, agility: -0.2, control: -0.25 } },
  'club-blend': { name: ['Solana Club Blend', 'Солана Баланс'], profile: 'balanced', rarity: 'common', visualStyle: 'balanced_hybrid',
    axes: { power: 0.2, agility: -0.1, control: 0.2 } },
} as const satisfies Record<string, { name: readonly [string, string]; profile: string; rarity: string;
  visualStyle: RacketSpecs['visualStyle']; axes: PrimaryAxes }>;

export type ClubFrameId = keyof typeof CLUB_FRAMES;
export const CLUB_FRAME_IDS = Object.keys(CLUB_FRAMES) as ClubFrameId[];
export const isClubFrame = (id: string): id is ClubFrameId => Object.hasOwn(CLUB_FRAMES, id);

export const CARBON_REWARD_FRAMES = {
  placement: { name: ['Placement Carbon','Карбон Контроль'], profile:'control', rarity:'rare', racketId:'racket_light_control' },
  overhead: { name: ['Overhead Carbon','Карбон Атака'], profile:'attack', rarity:'rare', racketId:'racket_heavy_power' },
} as const;

export function careerAppearance(state: DeltaState, kit: number, championShirt: boolean) {
  const racketId = state.clubFrame ?? state.athlete.equippedItems.racket;
  const racketStyle = state.clubFrame ? CLUB_FRAMES[state.clubFrame].visualStyle : EQUIPMENT_CATALOG[racketId]?.racketSpecs?.visualStyle;
  return {
    characterId: 'career-athlete',
    outfitId: championShirt ? 'champion-jersey' : kit >= 3 ? 'tour-kit' : kit === 2 ? 'club-kit' : 'starter-kit',
    equippedItems: {...state.athlete.equippedItems, racket: racketId},
    racketId, racketStyle, kit, championShirt,
  } as const;
}
