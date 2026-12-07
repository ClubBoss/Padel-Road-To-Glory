import type { PrimaryAxes, RacketSpecs } from '../../core/types';

interface Frame {
  name: readonly [string, string];
  use: readonly [string, string];
  axes: PrimaryAxes;
  rarity: 'basic' | 'club' | 'rare';
  value: number;
  visual: RacketSpecs['visualStyle'];
}

export const FRAMES = {
  borrowed: { name: ['Borrowed frame', 'Одолженная ракетка'], use: ['Familiar all-court frame', 'Привычная универсальная ракетка'],
    axes: { power: 0, agility: 0, control: 0 }, rarity: 'basic', value: 0, visual: 'starter' },
  sparrow: { name: ['Copper Sparrow', 'Медный воробей'], use: ['Quick resets at the glass', 'Быстрый возврат к позиции у стекла'],
    axes: { power: -0.4, agility: 0.75, control: 0.1 }, rarity: 'basic', value: 0, visual: 'light_control' },
  'club-touch': { name: ['Brisa Club Touch', 'Бриса Контроль'], use: ['Build the point with placement', 'Стройте розыгрыш точными ударами'],
    axes: { power: -0.35, agility: 0.2, control: 0.5 }, rarity: 'club', value: 15, visual: 'light_control' },
  'club-drive': { name: ['Martillo Club Drive', 'Мартильо Атака'], use: ['Finish overhead and press the net', 'Завершайте сверху и давите у сетки'],
    axes: { power: 0.55, agility: -0.2, control: -0.25 }, rarity: 'club', value: 16, visual: 'heavy_power' },
  'club-blend': { name: ['Solana Club Blend', 'Солана Баланс'], use: ['Switch between attack and placement', 'Чередуйте атаку и точные удары'],
    axes: { power: 0.2, agility: -0.1, control: 0.2 }, rarity: 'club', value: 14, visual: 'balanced_hybrid' },
  placement: { name: ['Placement Carbon', 'Карбон Контроль'], use: ['Shape deep lobs and patient returns', 'Играйте глубокими свечами и терпеливо защищайтесь'],
    axes: { power: -0.65, agility: 0.45, control: 1.1 }, rarity: 'rare', value: 26, visual: 'light_control' },
  overhead: { name: ['Overhead Carbon', 'Карбон Атака'], use: ['Commit to overhead finishes', 'Делайте ставку на завершение сверху'],
    axes: { power: 1.2, agility: -0.5, control: -0.35 }, rarity: 'rare', value: 27, visual: 'heavy_power' },
  kingfisher: { name: ['Tidal Kingfisher', 'Прибрежный зимородок'], use: ['Cover the glass and recover for the next ball', 'Защищайтесь у стекла и успевайте к следующему мячу'],
    axes: { power: -0.55, agility: 1.35, control: -0.2 }, rarity: 'rare', value: 25, visual: 'balanced_hybrid' },
  'tour-touch': { name: ['Tour Precision','Тур Точность'], use: ['Tour class: deep placement and control','Класс тура: глубина и контроль'], axes: { power: -0.45, agility: 0.6, control: 2.5 }, rarity: 'rare', value: 27, visual: 'light_control' },
  'tour-drive': { name: ['Tour Striker','Тур Атака'], use: ['Tour class: decisive overhead finishing','Класс тура: завершение сверху'], axes: { power: 2.6, agility: -0.35, control: -0.2 }, rarity: 'rare', value: 27, visual: 'heavy_power' },
} as const satisfies Record<string, Frame>;

export type FrameId = keyof typeof FRAMES;
export const isFrame = (id: unknown): id is FrameId => typeof id === 'string' && Object.hasOwn(FRAMES, id);
export const TOUR_FRAMES = ['tour-touch','tour-drive'] as const;
export const isTourFrame = (id: unknown): id is typeof TOUR_FRAMES[number] => TOUR_FRAMES.some(x=>x===id);
export const LEGACY_FRAME_IDS = (Object.keys(FRAMES) as FrameId[]).filter(id=>!isTourFrame(id));
export const frameIds = (permanent: boolean):FrameId[] => permanent ? [...LEGACY_FRAME_IDS,...TOUR_FRAMES] : LEGACY_FRAME_IDS;
export const BASIC_CASH_CENTS = 1800;

// Immutable V1 draws. Future tuning must add a pool ID rather than editing a queued case.
export const CASE_POOLS = {
  'club-1': [['club-touch', 32], ['club-drive', 32], ['club-blend', 36]],
  'circuit-1': [['club-touch', 20], ['club-drive', 20], ['club-blend', 20], ['placement', 14], ['overhead', 14], ['kingfisher', 12]],
  'title-1': [['placement', 34], ['overhead', 34], ['kingfisher', 32]],
  'tour-1': [['placement', 27], ['overhead', 27], ['kingfisher', 26], ['tour-touch', 10], ['tour-drive', 10]],
} as const satisfies Record<string, ReadonlyArray<readonly [FrameId, number]>>;

export type PoolId = keyof typeof CASE_POOLS;
export const CASE_POINT_PRICE = 38;
