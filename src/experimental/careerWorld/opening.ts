import { availableSp, type RpgState } from '../../lib/legacies/progression';
import { BASE_RACKET_V1 } from '../bplus/racketChoiceV1';
import type { IncState } from '../incrementalV02/state';
import type { DeltaState } from '../w19/deltaEngine';
import type { Pair } from './lessons';
import { dailyOpen } from './daily';

/**
 * A new career meets one section at a time. This is a view of saved facts and nothing else: no price, reward or match
 * depends on it, playing is never held back, and a section that already holds something of the player's is always open.
 */
export type Feature = 'gear' | 'talents' | 'partner' | 'clips' | 'goals' | 'invest' | 'mentors' | 'pairs' | 'practice' | 'tasks';
type Rule = Readonly<{ id: Feature; name: Pair; /** What opens it, in the player's words. */ after: Pair; open: (x: Facts) => boolean; /** The player already makes use of it, so it is no news. */ used?: (x: Facts) => boolean }>;
type Facts = Readonly<{ state: DeltaState; inc: IncState; rpg?: RpgState }>;

export const wornItems = (state: DeltaState) => Object.values(state.archive?.equipped ?? {}).filter(id => id && id !== BASE_RACKET_V1).length;
const skillPointsUsed = (rpg?: RpgState) => Boolean(rpg?.skillWebV1 && Object.values(rpg.skillWebV1.ranks).some(n => n > 0));
const anyPoint = (rpg?: RpgState) => Boolean(rpg && (skillPointsUsed(rpg) || rpg.learnedAngle || rpg.learnedNetRush || Object.values(rpg.ranks).some(n => n > 0)));

/** In the order a career meets them. Every rule has a way in by sets played, so a run of defeats never keeps a door shut. */
export const FEATURES: readonly Rule[] = [
  { id: 'gear', name: ['Gear', 'Снаряжение'], after: ['after your first win', 'после первой победы'], open: ({ state }) => state.wins > 0 || state.matchSeq >= 2 || wornItems(state) > 0, used: ({ state }) => wornItems(state) > 0 },
  { id: 'mentors', name: ['Mentors', 'Наставники'], after: ['after your first win', 'после первой победы'], open: ({ state, inc }) => state.wins > 0 || state.matchSeq >= 2 || Boolean(inc.world?.active || inc.world?.lessons.length), used: ({ inc }) => Boolean(inc.world?.active || inc.world?.lessons.length) },
  // The court itself comes first; the hall for trying shots follows once there has been a set or two to try them against.
  { id: 'practice', name: ['Practice', 'Practice'], after: ['after 2 sets', 'after 2 sets'], open: ({ state }) => state.matchSeq >= 2 || state.cleared > 0, used: ({ state }) => state.matchSeq > 6 },
  { id: 'invest', name: ['Invest', 'Вложения'], after: ['after 3 sets', 'после 3 сетов'], open: ({ state, inc }) => state.matchSeq >= 3 || inc.tier > 0, used: ({ inc }) => inc.tier > 0 || inc.spentCents > 0 },
  { id: 'talents', name: ['Talents', 'Таланты'], after: ['after 4 sets', 'после 4 сетов'], open: ({ state, rpg }) => state.matchSeq >= 4 || anyPoint(rpg) || Boolean(rpg && availableSp(rpg) > 1), used: ({ rpg }) => Boolean(skillPointsUsed(rpg) || rpg?.learnedAngle || rpg?.learnedNetRush) },
  { id: 'clips', name: ['Clips', 'Ролики'], after: ['after 5 sets', 'после 5 сетов'], open: ({ state, inc }) => state.matchSeq >= 5 || inc.contentDone > 0 || Boolean(inc.content), used: ({ inc }) => inc.contentDone > 0 || Boolean(inc.content) },
  { id: 'pairs', name: ['Pairs and challenges', 'Пары и вызовы'], after: ['after 6 sets', 'после 6 сетов'], open: ({ state }) => state.matchSeq >= 6 || state.cleared > 0 },
  { id: 'tasks', name: ['Tasks', 'Tasks'], after: ['after 7 sets', 'after 7 sets'], open: ({ state }) => dailyOpen({ seq: state.matchSeq, cleared: state.cleared }) },
  { id: 'goals', name: ['Career goals', 'Цели карьеры'], after: ['after 8 sets', 'после 8 сетов'], open: ({ state, inc }) => state.matchSeq >= 8 || state.cleared > 0 || Boolean(inc.world?.ambition), used: ({ inc }) => Boolean(inc.world?.ambition) },
  // The first other partner becomes available with the club title; before that the page has nothing to choose.
  { id: 'partner', name: ['Partner', 'Напарник'], after: ['with the club title', 'с титулом клуба'], open: ({ state }) => state.cleared > 0 || state.matchSeq >= 12 || Boolean(state.trialPartner) || Object.keys(state.athlete.story.pairHistory ?? {}).length > 1 },
];

export type Opening = Readonly<{ has: (id: Feature) => boolean; /** The next section to open, or nothing when all are open. */ next?: Rule; /** Opened, and not looked at yet. */ fresh: readonly Rule[] }>;
const ALL: Opening = { has: () => true, fresh: [] };
export const isFeature = (id: unknown): id is Feature => FEATURES.some(f => f.id === id);

export function opening(state: DeltaState, inc: IncState | undefined, rpg?: RpgState): Opening {
  const guide = inc?.world?.guide;
  if (!inc?.world || guide?.all) return ALL;
  const x: Facts = { state, inc, ...(rpg ? { rpg } : {}) }, open = new Set(FEATURES.filter(f => f.open(x)).map(f => f.id));
  const next = FEATURES.find(f => !open.has(f.id));
  // Marks belong to the first steps only. A career that was already under way is never told that its own tools are new.
  const fresh = state.cleared > 1 || state.matchSeq > 40 ? [] : FEATURES.filter(f => open.has(f.id) && !f.used?.(x) && !guide?.seen?.includes(f.id));
  return { has: id => open.has(id), ...(next ? { next } : {}), fresh: guide || state.matchSeq <= 12 ? fresh : [] };
}

/**
 * Smaller doors inside a section, which open without an announcement once there is something behind them. A new career
 * meets a calm screen; a career with a title, or one that asked for everything, has all of them.
 */
const DOORS = { records: 1, attributes: 1, profile: 2, goals: 2, trainer: 3, totals: 8 } as const;
export type Door = keyof typeof DOORS;
export const doorOpen = (state: DeltaState, inc: IncState | undefined, door: Door) =>
  !inc?.world || Boolean(inc.world.guide?.all) || state.cleared > 0 || state.matchSeq >= DOORS[door];
