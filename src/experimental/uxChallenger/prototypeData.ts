import type { EquipmentLoadout } from '../integratedMatch/contract';

export type UxLocale = 'en' | 'ru';
export type UxVariant = 'world-first' | 'sport-first';
export type UxTab = 'home' | 'locker' | 'tour';
export type TacticId = 'balanced' | 'net_pressure' | 'patient_defense';
export type AxisId = 'power' | 'agility' | 'control';
export type GearSlot = 'racket' | 'jersey' | 'overgrip' | 'wristband' | 'shorts' | 'shoes';

export interface SampleGearItem {
  readonly id: string;
  readonly slot: GearSlot;
  readonly name: { readonly en: string; readonly ru: string };
  readonly tier: number;
  readonly grade: 'starter' | 'common' | 'rare' | 'epic';
  readonly visualId?: string;
  readonly swatch?: string;
  readonly visualSupported: boolean;
  readonly bonus: { readonly power: number; readonly agility: number; readonly control: number };
}

export interface SampleClub {
  readonly id: string;
  readonly tier: number;
  readonly name: { readonly en: string; readonly ru: string };
  readonly rivalPair: string;
  readonly rivalNote: { readonly en: string; readonly ru: string };
  readonly status: 'current' | 'next' | 'locked';
  readonly rewardCash: number;
  readonly rewardXp: number;
  readonly rewardPp: number;
}

export interface SampleMatchOutcome {
  readonly won: boolean;
  readonly score: string;
  readonly rivalPair: string;
  readonly tactic: TacticId;
  readonly cashDelta: number;
  readonly xpDelta: number;
  readonly ppDelta: number;
  readonly shots: number;
  readonly winners: number;
}

export interface PrototypeCareerState {
  readonly sets: number;
  readonly wins: number;
  readonly titles: number;
  readonly cash: number;
  readonly xp: number;
  readonly pp: number;
  readonly axes: Record<AxisId, number>;
  readonly tactic: TacticId;
  readonly clubIndex: number;
  readonly ownedIds: readonly string[];
  readonly equipped: Record<GearSlot, string>;
  readonly lastOutcome?: SampleMatchOutcome;
  readonly caseNotice?: { readonly en: string; readonly ru: string };
}

export const SAMPLE_GEAR: readonly SampleGearItem[] = [
  { id: 'starter:racket', slot: 'racket', name: { en: 'Northglass Starter', ru: 'Базовая Northglass' }, tier: 1, grade: 'starter', visualId: 'northglass', swatch: '#6eb8d4', visualSupported: true, bonus: { power: 0, agility: 0, control: 0 } },
  { id: '1:racket:rare', slot: 'racket', name: { en: 'Backyard Match Frame', ru: 'Матчевая Backyard' }, tier: 1, grade: 'rare', visualId: 'backyard', swatch: '#d9845b', visualSupported: true, bonus: { power: 0.7, agility: 0, control: 0.3 } },
  { id: '3:racket:epic', slot: 'racket', name: { en: 'Graphite Pro Carbon', ru: 'Карбон Graphite Pro' }, tier: 3, grade: 'epic', visualId: 'graphite_pro', swatch: '#4b5563', visualSupported: true, bonus: { power: 1.4, agility: 0.2, control: 0.6 } },
  { id: 'starter:jersey', slot: 'jersey', name: { en: 'Club Teal Kit', ru: 'Клубная бирюзовая' }, tier: 1, grade: 'starter', visualId: 'starter', swatch: '#2b7a78', visualSupported: true, bonus: { power: 0, agility: 0, control: 0 } },
  { id: '1:jersey:rare', slot: 'jersey', name: { en: 'Backyard Match Jersey', ru: 'Форма Backyard Match' }, tier: 1, grade: 'rare', visualId: 'backyard', swatch: '#d9845b', visualSupported: true, bonus: { power: 0, agility: 0.5, control: 0.2 } },
  { id: '2:jersey:epic', slot: 'jersey', name: { en: 'Northglass Slate Kit', ru: 'Форма Northglass Slate' }, tier: 2, grade: 'epic', visualId: 'club_slate', swatch: '#475569', visualSupported: true, bonus: { power: 0.3, agility: 0.8, control: 0.4 } },
  { id: 'starter:overgrip', slot: 'overgrip', name: { en: 'Cream Tack Grip', ru: 'Кремовая обмотка' }, tier: 1, grade: 'starter', visualId: 'cream', swatch: '#f5ebd6', visualSupported: true, bonus: { power: 0, agility: 0, control: 0 } },
  { id: '1:overgrip:rare', slot: 'overgrip', name: { en: 'Coral Pro Grip', ru: 'Коралловая обмотка' }, tier: 1, grade: 'rare', visualId: 'coral', swatch: '#e07a5f', visualSupported: true, bonus: { power: 0.1, agility: 0, control: 0.5 } },
  { id: 'starter:wristband', slot: 'wristband', name: { en: 'Navy Club Band', ru: 'Тёмно-синий напульсник' }, tier: 1, grade: 'starter', visualId: 'navy', swatch: '#1e3a5f', visualSupported: true, bonus: { power: 0, agility: 0, control: 0 } },
  { id: '1:wristband:rare', slot: 'wristband', name: { en: 'Amber Match Band', ru: 'Янтарный напульсник' }, tier: 1, grade: 'rare', visualId: 'amber', swatch: '#f4c87a', visualSupported: true, bonus: { power: 0.2, agility: 0.3, control: 0.2 } },
  { id: 'starter:shorts', slot: 'shorts', name: { en: 'Starter Court Shorts', ru: 'Базовые шорты' }, tier: 1, grade: 'starter', visualSupported: false, bonus: { power: 0, agility: 0, control: 0 } },
  { id: '1:shorts:common', slot: 'shorts', name: { en: 'Backyard Rally Shorts', ru: 'Шорты Backyard Rally' }, tier: 1, grade: 'common', visualSupported: false, bonus: { power: 0, agility: 0.4, control: 0.1 } },
  { id: 'starter:shoes', slot: 'shoes', name: { en: 'Starter Turf Shoes', ru: 'Базовые кроссовки' }, tier: 1, grade: 'starter', visualSupported: false, bonus: { power: 0, agility: 0, control: 0 } },
];

export const SAMPLE_CLUBS: readonly SampleClub[] = [
  { id: 'backyard', tier: 1, name: { en: 'The Backyard', ru: 'Задний двор' }, rivalPair: 'Mia & Leo', rivalNote: { en: 'Club Regulars · Balanced', ru: 'Завсегдатаи клуба · Баланс' }, status: 'current', rewardCash: 25, rewardXp: 24, rewardPp: 4 },
  { id: 'northglass', tier: 2, name: { en: 'Northglass Club', ru: 'Клуб Northglass' }, rivalPair: 'Nora & Sam', rivalNote: { en: 'Net Rushers · Aggressive', ru: 'Игра у сетки · Агрессия' }, status: 'next', rewardCash: 40, rewardXp: 36, rewardPp: 6 },
  { id: 'saltline', tier: 3, name: { en: 'Saltline Arena', ru: 'Арена Saltline' }, rivalPair: 'Inez & Dani', rivalNote: { en: 'Glass Specialists · Defense', ru: 'Мастера стекла · Защита' }, status: 'locked', rewardCash: 65, rewardXp: 52, rewardPp: 9 },
  { id: 'crown', tier: 4, name: { en: 'Crown Court', ru: 'Королевский корт' }, rivalPair: 'Rico & Sofia', rivalNote: { en: 'Club Champions · All-court', ru: 'Чемпионы · Универсалы' }, status: 'locked', rewardCash: 100, rewardXp: 80, rewardPp: 12 },
];

export const INITIAL_PROTOTYPE_STATE: PrototypeCareerState = {
  sets: 2,
  wins: 2,
  titles: 0,
  cash: 225,
  xp: 68,
  pp: 8,
  axes: { power: 4.4, agility: 6.0, control: 5.0 },
  tactic: 'balanced',
  clubIndex: 0,
  ownedIds: [
    'starter:racket', '1:racket:rare',
    'starter:jersey', '1:jersey:rare',
    'starter:overgrip', '1:overgrip:rare',
    'starter:wristband', '1:wristband:rare',
    'starter:shorts', '1:shorts:common',
    'starter:shoes',
  ],
  equipped: {
    racket: 'starter:racket',
    jersey: 'starter:jersey',
    overgrip: 'starter:overgrip',
    wristband: 'starter:wristband',
    shorts: 'starter:shorts',
    shoes: 'starter:shoes',
  },
};

export function gearById(id: string): SampleGearItem {
  return SAMPLE_GEAR.find(g => g.id === id) ?? SAMPLE_GEAR[0]!;
}

export function effectiveAxes(state: PrototypeCareerState): Record<AxisId, number> {
  const out = { ...state.axes };
  for (const id of Object.values(state.equipped)) {
    const item = gearById(id);
    out.power += item.bonus.power;
    out.agility += item.bonus.agility;
    out.control += item.bonus.control;
  }
  return out;
}

export function equipmentLoadoutOf(state: PrototypeCareerState): EquipmentLoadout {
  return {
    racket: gearById(state.equipped.racket).visualId ?? 'northglass',
    jersey: gearById(state.equipped.jersey).visualId ?? 'starter',
    overgrip: gearById(state.equipped.overgrip).visualId ?? 'cream',
    wristband: gearById(state.equipped.wristband).visualId ?? 'navy',
    shorts: state.equipped.shorts,
    shoes: state.equipped.shoes,
  };
}

export function liveMatchUrl(ru: boolean): string {
  return `/?liveCareer=1&physical=1&execution=power-v1&visual=premium-v1${ru ? '&lang=ru' : ''}`;
}
