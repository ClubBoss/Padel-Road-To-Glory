import type { MatchPlan } from '../../core/match/rallyTrace';
import type { PrimaryAxisId } from '../../core/types';
import { allocate, angleAccess, availableSp, permanentRank, type Axis, type RpgState } from '../../lib/legacies/progression';
import { ARCHIVE_SLOTS, archiveModel, type ArchiveLoadout } from '../bplus/archive';
import { DEVELOPMENT_CAP } from '../v10c/development';
import type { DeltaState } from '../w19/deltaEngine';
import { focusKitFitting } from './kitFocus';
import { reviewKitPreset } from './ownedKitPresets';
import { earthTrainingGoal } from './earthTrainingProgress';
import type { PreparationTarget } from './rematchPreparation';

/**
 * Career build: a player-chosen development direction over the three live shared axes.
 * It is an optional local preference (same pattern as owned-kit presets), never career authority.
 * Every action it offers is an existing authorized operation: a free drill, a live point placed with
 * the existing allocate action, learning the existing Soft Angle, a trainer level through the existing
 * Home quote, or an owned-kit fitting reviewed by the existing atomic fitting flow. The Endurance build
 * uses only the existing Earth route (live point, 60s Earth program, Endurance trainer quote) and its
 * existing career-Live reserve; Endurance hybrids stay out while their Mastery functions are on HOLD.
 */
export const CAREER_BUILDS = ['power', 'agility', 'control', 'endurance', 'power-agility', 'power-control', 'agility-control'] as const;
export type CareerBuild = typeof CAREER_BUILDS[number];

/** Base-drill axes of a build (Endurance has no base drill; it grows through the Earth route). */
export const buildAxes = (build: CareerBuild): readonly PrimaryAxisId[] =>
  build === 'endurance' ? [] : build.split('-') as PrimaryAxisId[];
export const buildLiveAxes = (build: CareerBuild): readonly Axis[] => build === 'endurance' ? ['endurance'] : buildAxes(build);
export const isHybridBuild = (build: CareerBuild) => build.includes('-');

/** Approved Athlete Mastery v2 node each direction grows toward. Name only: its court function is not shipped. */
/** Endurance has no node named here: its Mastery placement is not part of this candidate. */
export const BUILD_MASTERY_TARGET: Readonly<Partial<Record<CareerBuild, { id: string; en: string; ru: string }>>> = {
  power: { id: 'S1', en: 'Finisher', ru: 'Финишёр' },
  agility: { id: 'S2', en: 'Retriever', ru: 'Ретривер' },
  control: { id: 'S3', en: 'Point Constructor', ru: 'Конструктор розыгрыша' },
  'power-agility': { id: 'H1', en: 'Net Closer', ru: 'Закрывающий у сетки' },
  'power-control': { id: 'H2', en: 'Placed Attacker', ru: 'Точный атакующий' },
  'agility-control': { id: 'H4', en: 'Recovery & Reset', ru: 'Возврат и перезапуск' },
};

export function careerBuildEnabled(url: Pick<Location, 'hostname' | 'search' | 'pathname'>): boolean {
  const query = new URLSearchParams(url.search);
  return ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) &&
    /^\/playtest\/?$/.test(url.pathname) && query.getAll('careerBuild1').join(',') === '1' &&
    !['offline','localoffline','proof','seed','savekey','cup'].some(key => query.has(key));
}

type Read = Pick<Storage, 'getItem'>;
type Write = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
const object = (value: unknown): value is Record<string, unknown> =>
  Boolean(value && typeof value === 'object' && !Array.isArray(value));
const buildKey = (namespace: string, career: number) => `${namespace}:career-build-v1:${career}`;
const recipeKey = (namespace: string, career: number) => `${namespace}:match-builds-v1:${career}`;
const isBuild = (value: unknown): value is CareerBuild => CAREER_BUILDS.includes(value as CareerBuild);

export function readCareerBuild(namespace: string | undefined, career: number, storage?: Read): CareerBuild | undefined {
  if (!namespace || !Number.isSafeInteger(career)) return;
  try {
    const raw = (storage ?? window.localStorage).getItem(buildKey(namespace, career));
    const data: unknown = raw === null ? undefined : JSON.parse(raw);
    if (object(data) && data.version === 1 && data.career === career && isBuild(data.build)) return data.build;
  } catch { /* unreadable preference: no build */ }
}

/** Optional local preference only. No career, economy or save write. */
export function writeCareerBuild(namespace: string | undefined, career: number, build: CareerBuild | undefined, storage?: Write): boolean {
  if (!namespace || !Number.isSafeInteger(career) || (build !== undefined && !isBuild(build))) return false;
  try {
    const target = storage ?? window.localStorage, id = buildKey(namespace, career);
    const before = target.getItem(id);
    if (before !== null) {
      const existing: unknown = JSON.parse(before);
      if (!object(existing) || existing.version !== 1 || existing.career !== career || !isBuild(existing.build)) return false;
    }
    if (!build) { target.removeItem(id); return target.getItem(id) === null; }
    const raw = JSON.stringify({ version: 1, career, build });
    target.setItem(id, raw);
    return target.getItem(id) === raw;
  } catch { return false; }
}

export type BuildAxisProgress = Readonly<{ axis: PrimaryAxisId; base: number; live: number; cap: number }>;

/** Base drill level plus permanent live rank, per build axis: the two permanent routes that exist today. */
export function buildProgress(state: DeltaState, rpg: RpgState | undefined, build: CareerBuild): BuildAxisProgress[] {
  return buildAxes(build).map(axis => ({
    axis, base: state.athlete.axes[axis], live: rpg ? permanentRank(rpg, axis) : 0, cap: DEVELOPMENT_CAP,
  }));
}

/** Endurance progress on the existing Earth route: live rank (points + effort ranks at 30/90) and effort. */
export function enduranceProgress(rpg: RpgState | undefined) {
  if (!rpg) return;
  return { live: permanentRank(rpg, 'endurance'), effort: rpg.effort.endurance, goal: earthTrainingGoal(rpg.effort.endurance) };
}

export type BuildSteps = Readonly<{
  /** Build axis that most needs a free drill (lowest base level under the cap). */
  drillAxis?: PrimaryAxisId;
  /** Build axis for the next live development point, when one is free. */
  pointAxis?: Axis;
  /** Soft Angle can be learned now, free, through the existing rule (Control builds only). */
  learnAngle: boolean;
  /** Finishing this allocation could leave an eligible optional technique without its one refundable point. */
  pointNeedsTechniqueReview: boolean;
  /** Review only: the existing progression screen owns actual learning and equipment. */
  angleReview?: 'equip' | 'equipped' | 'needs-point';
  /** Endurance build: the existing 60s Earth program still adds effort toward the next training rank. */
  earthDrill: boolean;
  /** Build axis with an owned, strictly better worn-kit fitting. */
  kitAxis?: PrimaryAxisId;
}>;

const lowest = (axes: readonly PrimaryAxisId[], score: (a: PrimaryAxisId) => number) =>
  axes.reduce<PrimaryAxisId | undefined>((best, a) => (best === undefined || score(a) < score(best) ? a : best), undefined);

/** What the chosen build can do next. Read-only: each answer still goes through its own existing authority. */
export function buildSteps(state: DeltaState, rpg: RpgState | undefined, build: CareerBuild): BuildSteps {
  const axes = buildAxes(build);
  const drillable = axes.filter(a => state.athlete.axes[a] < DEVELOPMENT_CAP);
  const drillAxis = lowest(drillable, a => state.athlete.axes[a]);
  const live = buildLiveAxes(build);
  const editable = !state.draft && !state.tour?.active;
  const pointAxis = editable && rpg && availableSp(rpg) > 0
    ? live.reduce<Axis | undefined>((best, a) => (best === undefined || permanentRank(rpg, a) < permanentRank(rpg, best) ? a : best), undefined)
    : undefined;
  const control = axes.includes('control');
  const learnAngle = Boolean(editable && rpg && control && !rpg.learnedAngle && angleAccess(rpg));
  const pointNeedsTechniqueReview = Boolean(rpg && pointAxis && availableSp(rpg) === 1 && !rpg.activeAngle &&
    (angleAccess(rpg) || angleAccess(allocate(rpg, pointAxis))));
  const angleReview = editable && rpg && control && rpg.learnedAngle && angleAccess(rpg)
    ? rpg.activeAngle ? 'equipped' : availableSp(rpg) > 0 ? 'equip' : 'needs-point'
    : undefined;
  const earthDrill = Boolean(rpg && build === 'endurance' && earthTrainingGoal(rpg.effort.endurance) !== undefined);
  const fittable = axes.filter(a => focusKitFitting(state, a));
  const kitAxis = fittable.includes(drillAxis ?? axes[0]!) ? (drillAxis ?? axes[0]) : fittable[0];
  return { drillAxis, pointAxis, learnAngle, pointNeedsTechniqueReview, angleReview, earthDrill, kitAxis };
}

// ---------- Portable match builds (Mastery v2 X1 preparation function, plan/side/owned kit only) ----------

export const MATCH_PLANS: readonly MatchPlan[] = ['balanced', 'net_pressure', 'patient_defense'];
export type RecipeSlot = 'A' | 'B';
/** `kit` empty means the build keeps whatever kit is worn (only plan and side are staged). */
export type MatchRecipe = Readonly<{ plan: MatchPlan; side?: 'left' | 'right'; kit: Readonly<ArchiveLoadout> }>;
type Recipes = Partial<Record<RecipeSlot, MatchRecipe>>;

function catalogKit(value: unknown): value is ArchiveLoadout {
  return object(value) && Object.keys(value).length > 0 && Object.entries(value).every(([slot, id]) =>
    ARCHIVE_SLOTS.includes(slot as typeof ARCHIVE_SLOTS[number]) && typeof id === 'string' &&
    archiveModel(id as Parameters<typeof archiveModel>[0])?.slot === slot);
}
function validRecipe(value: unknown): value is MatchRecipe {
  return object(value) && MATCH_PLANS.includes(value.plan as MatchPlan) &&
    (value.side === undefined || value.side === 'left' || value.side === 'right') &&
    (catalogKit(value.kit) || (object(value.kit) && Object.keys(value.kit).length === 0));
}

function decodeRecipes(raw: string | null, career: number): Recipes | undefined {
  if (raw === null) return {};
  const data: unknown = JSON.parse(raw);
  if (!object(data) || data.version !== 1 || data.career !== career || !object(data.recipes) ||
      Object.entries(data.recipes).some(([slot, r]) => (slot !== 'A' && slot !== 'B') || !validRecipe(r))) return;
  return data.recipes as Recipes;
}

export function readMatchRecipes(namespace: string | undefined, career: number, storage?: Read): Recipes {
  if (!namespace || !Number.isSafeInteger(career)) return {};
  try { return decodeRecipes((storage ?? window.localStorage).getItem(recipeKey(namespace, career)), career) ?? {}; }
  catch { return {}; }
}

/** Optional local UI preference. Corrupt or future data is preserved, never overwritten. */
export function saveMatchRecipe(namespace: string | undefined, career: number, slot: RecipeSlot, recipe: MatchRecipe, storage?: Write): boolean {
  if (!namespace || !Number.isSafeInteger(career) || (slot !== 'A' && slot !== 'B') || !validRecipe(recipe)) return false;
  try {
    const target = storage ?? window.localStorage, id = recipeKey(namespace, career);
    const current = decodeRecipes(target.getItem(id), career);
    if (!current) return false;
    const clean: MatchRecipe = { plan: recipe.plan, ...(recipe.side ? { side: recipe.side } : {}), kit: { ...recipe.kit } };
    const raw = JSON.stringify({ version: 1, career, recipes: { ...current, [slot]: clean } });
    target.setItem(id, raw);
    return target.getItem(id) === raw;
  } catch { return false; }
}

export type RecipeReview =
  | { kind: 'ready'; recipe: MatchRecipe; kit: 'current' }
  | { kind: 'ready'; recipe: MatchRecipe; kit: 'review'; fitting: NonNullable<ReturnType<typeof reviewKitPreset>> & { kind: 'review' } }
  | { kind: 'stale'; recipe: MatchRecipe };

/**
 * Revalidate a saved build against the current career before anything is staged. The kit must still be
 * owned and reachable with the existing equip action; otherwise the whole recipe is stale (no partial apply).
 */
export function reviewMatchRecipe(state: DeltaState, recipe: MatchRecipe, sideAvailable: boolean): RecipeReview {
  if (recipe.side && !sideAvailable) return { kind: 'stale', recipe };
  if (!Object.keys(recipe.kit).length) return { kind: 'ready', recipe, kit: 'current' };
  const kit = reviewKitPreset(state, recipe.kit);
  if (!kit) return { kind: 'stale', recipe };
  return kit.kind === 'current' ? { kind: 'ready', recipe, kit: 'current' } : { kind: 'ready', recipe, kit: 'review', fitting: kit };
}

export const sameRecipe = (a: MatchRecipe | undefined, b: MatchRecipe | undefined) => Boolean(a && b &&
  a.plan === b.plan && a.side === b.side && (!Object.keys(a.kit).length || ARCHIVE_SLOTS.every(slot => a.kit[slot] === b.kit[slot])));

/** Consolidate plan + side into one preference write; a second spread of old setup would undo the plan. */
export function recipePreparationUpdate(preparation: PreparationTarget | undefined, prepared: boolean,
  preserve: boolean, sides: boolean, plan: MatchPlan, side: MatchRecipe['side']): PreparationTarget | undefined {
  if (!preparation || !prepared || !preserve) return;
  return { ...preparation, plan, ...(sides && preparation.development === 'live' ? { side } : {}) };
}
