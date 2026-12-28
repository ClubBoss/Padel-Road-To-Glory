import type { MatchPlan } from '../../core/match/rallyTrace';
import type { PrimaryAxisId } from '../../core/types';
import { allocate, angleAccess, availableSp, permanentRank, techniqueAccessV1, techniqueEquippedCountV1, techniqueProfileSignedOrdinary, toggleAngle, toggleNetRush, type Axis, type RpgState } from '../../lib/legacies/progression';
import { TECHNIQUE_ACTIVE_CAP_V1, TECHNIQUE_PROFILE_V1 } from '../athleteMastery9/techniqueRegistryV1';
import { ARCHIVE_SLOTS, archiveModel, type ArchiveLoadout } from '../bplus/archive';
import { BASE_RACKET_V1, isLiveRacketVariantV1, readRacketChoiceV1, type RacketModelChoiceV1 } from '../bplus/racketChoiceV1';
import { applyLiveSpecialization } from '../talentV03/liveSpecialization';
import type { SpecializationFluency } from '../talentV03/LiveSpecializations';
import { DEVELOPMENT_CAP } from '../v10c/development';
import type { DeltaState } from '../w19/deltaEngine';
import { focusKitFitting } from './kitFocus';
import { applyKitFitting, ordinaryCollectionFittingAvailable } from './kitFitting';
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
  /** Build axis for the next live skill point, when one is free. */
  pointAxis?: Axis;
  /** Soft Angle can be learned now, free, through the existing rule (Control builds only). */
  learnAngle: boolean;
  /** Finishing this allocation could leave an eligible optional technique without its one refundable point. */
  pointNeedsTechniqueReview: boolean;
  /** Review only: the existing progression screen owns actual learning and equipment. */
  angleReview?: 'equip' | 'equipped' | 'needs-point' | 'needs-slot';
  /** The ordinary catalogue requires a signed on-court result, not merely XP from Quick. */
  needsLiveSet?: true;
  /** Endurance build: the existing 60s Earth program still adds effort toward the next training rank. */
  earthDrill: boolean;
  /** This profile already has all the sporting benefits of a further Earth investment. */
  earthFullyInvested?: true;
  /** Build axis with an owned, strictly better worn-kit fitting. */
  kitAxis?: PrimaryAxisId;
}>;

const lowest = (axes: readonly PrimaryAxisId[], score: (a: PrimaryAxisId) => number) =>
  axes.reduce<PrimaryAxisId | undefined>((best, a) => (best === undefined || score(a) < score(best) ? a : best), undefined);

/** Current ordinary technique authority; other historical profiles still use legacy gates. */
export const buildAngleAccess = (rpg:RpgState) => rpg.techniqueProfileV1===TECHNIQUE_PROFILE_V1
  ? techniqueAccessV1(rpg,'soft_angle') : angleAccess(rpg);

/** What the chosen build can do next. Read-only: each answer still goes through its own existing authority. */
export function buildSteps(state: DeltaState, rpg: RpgState | undefined, build: CareerBuild): BuildSteps {
  const axes = buildAxes(build);
  const drillable = axes.filter(a => state.athlete.axes[a] < DEVELOPMENT_CAP);
  const drillAxis = lowest(drillable, a => state.athlete.axes[a]);
  const live = buildLiveAxes(build);
  const editable = !state.draft && !state.tour?.active;
  // Current Collection B uses Unified Stamina (cost bottoms out at four
  // permanent ranks) and Prime recovery (four *invested* points). The
  // admitted Glass Counter tops out at four, too. Never let effort ranks
  // alone suppress the fourth investment. Older sporting laws stay intact.
  const earthFullyInvested = build === 'endurance' && state.archive?.upgradeTargetV1 === 2 &&
    rpg?.athleteDevelopmentV1 === 3 && rpg.ranks.endurance >= 4;
  const pointAxis = editable && !earthFullyInvested && rpg && availableSp(rpg) > 0
    ? live.reduce<Axis | undefined>((best, a) => (best === undefined || permanentRank(rpg, a) < permanentRank(rpg, best) ? a : best), undefined)
    : undefined;
  const control = axes.includes('control');
  const ordinary = rpg?.techniqueProfileV1===TECHNIQUE_PROFILE_V1;
  const canChangeTechniques=editable&&(!ordinary||!state.trialPartner&&!state.sportResearch);
  const hasSlot=(!ordinary||!rpg||techniqueEquippedCountV1(rpg)<TECHNIQUE_ACTIVE_CAP_V1);
  const needsLiveSet=Boolean(ordinary&&rpg&&control&&!techniqueProfileSignedOrdinary(rpg));
  const learnAngle = Boolean(canChangeTechniques && rpg && control && !rpg.learnedAngle && buildAngleAccess(rpg));
  const pointNeedsTechniqueReview = Boolean(canChangeTechniques && hasSlot && rpg && pointAxis && availableSp(rpg) === 1 && !rpg.activeAngle &&
    (buildAngleAccess(rpg) || buildAngleAccess(allocate(rpg, pointAxis))));
  const angleReview = canChangeTechniques && rpg && control && rpg.learnedAngle && buildAngleAccess(rpg)
    ? rpg.activeAngle ? 'equipped' : !hasSlot ? 'needs-slot' : availableSp(rpg) > 0 ? 'equip' : 'needs-point'
    : undefined;
  const earthDrill = Boolean(!earthFullyInvested && rpg && build === 'endurance' && earthTrainingGoal(rpg.effort.endurance) !== undefined);
  const fittable = axes.filter(a => focusKitFitting(state, a));
  const kitAxis = fittable.includes(drillAxis ?? axes[0]!) ? (drillAxis ?? axes[0]) : fittable[0];
  return { drillAxis, pointAxis, learnAngle, pointNeedsTechniqueReview, angleReview, earthDrill, kitAxis, ...(needsLiveSet ? {needsLiveSet:true as const}:{}), ...(earthFullyInvested ? { earthFullyInvested: true as const } : {}) };
}

// ---------- Portable ordinary Live builds (existing A/B slots; optional exact talent & tuning pins) ----------

export const MATCH_PLANS: readonly MatchPlan[] = ['balanced', 'net_pressure', 'patient_defense'];
export type RecipeSlot = 'A' | 'B';
/** Legacy slots omit technique and racketModel, meaning keep the current talent and tuning.
 * The tuning pin is an assertion of the one already earned Backyard model, never an equip/retune action. */
export type RecipeTechnique = 'none' | 'angle' | 'rush' | 'both';
const RECIPE_TECHNIQUES: readonly RecipeTechnique[] = ['none','angle','rush','both'];
export type MatchRecipe = Readonly<{
  plan: MatchPlan; side?: 'left' | 'right'; kit: Readonly<ArchiveLoadout>;
  technique?: RecipeTechnique; racketModel?: RacketModelChoiceV1;
}>;
export type { SpecializationFluency };
type Recipes = Partial<Record<RecipeSlot, MatchRecipe>>;

function catalogKit(value: unknown): value is ArchiveLoadout {
  return object(value) && Object.keys(value).length > 0 && Object.entries(value).every(([slot, id]) =>
    ARCHIVE_SLOTS.includes(slot as typeof ARCHIVE_SLOTS[number]) && typeof id === 'string' &&
    archiveModel(id as Parameters<typeof archiveModel>[0])?.slot === slot);
}
function validRecipe(value: unknown): value is MatchRecipe {
  if (!object(value) || !Object.hasOwn(value,'plan') || !Object.hasOwn(value,'kit') ||
      Object.keys(value).some(key => !['plan','side','kit','technique','racketModel'].includes(key)) ||
      !MATCH_PLANS.includes(value.plan as MatchPlan) ||
      (value.side !== undefined && value.side !== 'left' && value.side !== 'right') ||
      !(catalogKit(value.kit) || (object(value.kit) && Object.keys(value.kit).length === 0))) return false;
  const kit = value.kit as ArchiveLoadout;
  return (!Object.hasOwn(value,'technique') || RECIPE_TECHNIQUES.includes(value.technique as RecipeTechnique)) &&
    (!Object.hasOwn(value,'racketModel') || kit.racket === BASE_RACKET_V1 &&
      (value.racketModel === BASE_RACKET_V1 || isLiveRacketVariantV1(value.racketModel, true, true)));
}

type RecipeEnvelope = {version: 1 | 2; recipes: Recipes};
function decodeRecipes(raw: string | null, career: number): RecipeEnvelope | undefined {
  if (raw === null) return {version:1, recipes:{}};
  const data: unknown = JSON.parse(raw);
  if (!object(data) || (data.version !== 1 && data.version !== 2) || data.career !== career || !object(data.recipes) ||
      Object.entries(data.recipes).some(([slot, r]) => (slot !== 'A' && slot !== 'B') || !validRecipe(r) ||
        (data.version === 1 && (r.technique !== undefined || r.racketModel !== undefined)))) return;
  return {version:data.version, recipes:data.recipes as Recipes};
}

export function readMatchRecipes(namespace: string | undefined, career: number, storage?: Read): Recipes {
  if (!namespace || !Number.isSafeInteger(career)) return {};
  try { return decodeRecipes((storage ?? window.localStorage).getItem(recipeKey(namespace, career)), career)?.recipes ?? {}; }
  catch { return {}; }
}

/** Optional local UI preference. Corrupt or future data is preserved, never overwritten. */
export function saveMatchRecipe(namespace: string | undefined, career: number, slot: RecipeSlot, recipe: MatchRecipe, storage?: Write): boolean {
  if (!namespace || !Number.isSafeInteger(career) || (slot !== 'A' && slot !== 'B') || !validRecipe(recipe)) return false;
  try {
    const target = storage ?? window.localStorage, id = recipeKey(namespace, career);
    const current = decodeRecipes(target.getItem(id), career);
    if (!current) return false;
    const clean: MatchRecipe = { plan: recipe.plan, ...(recipe.side ? { side: recipe.side } : {}), kit: { ...recipe.kit },
      ...(recipe.technique === undefined ? {} : {technique:recipe.technique}),
      ...(recipe.racketModel === undefined ? {} : {racketModel:recipe.racketModel}) };
    // Old code deliberately does not apply a newer slot partially on rollback.
    const version = current.version === 2 || clean.technique !== undefined || clean.racketModel !== undefined ? 2 : 1;
    const raw = JSON.stringify({ version, career, recipes: { ...current.recipes, [slot]: clean } });
    target.setItem(id, raw);
    return target.getItem(id) === raw;
  } catch { return false; }
}

/** Write the two matched empty-slot preferences in one operation. A pre-existing
 * build, unreadable preference or future format never gets replaced here. */
export function saveEmptyAirComparisonRecipes(namespace:string,career:number,a:MatchRecipe,b:MatchRecipe,storage?:Write) {
  if (!namespace || !Number.isSafeInteger(career) || !validRecipe(a) || !validRecipe(b) ||
      a.technique!=='rush' || b.technique!=='none' || a.plan!==b.plan || a.side!==b.side ||
      a.racketModel!==b.racketModel || !ARCHIVE_SLOTS.every(slot=>a.kit[slot]===b.kit[slot])) return false;
  try {
    const target=storage ?? window.localStorage, id=recipeKey(namespace,career);
    const current=decodeRecipes(target.getItem(id),career);
    if (!current || current.recipes.A || current.recipes.B) return false;
    const raw=JSON.stringify({version:2,career,recipes:{A:a,B:b}});
    target.setItem(id,raw);
    return target.getItem(id)===raw;
  } catch { return false; }
}

export type RecipeReview =
  | { kind: 'ready'; recipe: MatchRecipe; kit: 'current' }
  | { kind: 'ready'; recipe: MatchRecipe; kit: 'review'; fitting: NonNullable<ReturnType<typeof reviewKitPreset>> & { kind: 'review' } }
  | { kind: 'stale'; recipe: MatchRecipe };

function reviewRecipeKit(state: DeltaState, recipe: MatchRecipe, sideAvailable: boolean): RecipeReview {
  if (!validRecipe(recipe) || (recipe.side && !sideAvailable)) return { kind: 'stale', recipe };
  if (!Object.keys(recipe.kit).length) return { kind: 'ready', recipe, kit: 'current' };
  const kit = reviewKitPreset(state, recipe.kit);
  if (!kit) return { kind: 'stale', recipe };
  return kit.kind === 'current' ? { kind: 'ready', recipe, kit: 'current' } : { kind: 'ready', recipe, kit: 'review', fitting: kit };
}

export function recipeTechnique(rpg: RpgState): RecipeTechnique {
  return rpg.activeAngle ? rpg.activeNetRush ? 'both' : 'angle' : rpg.activeNetRush ? 'rush' : 'none';
}

export function recipeRacketModel(state: DeltaState, rpg: RpgState, kit: MatchRecipe['kit']): RacketModelChoiceV1 | undefined {
  const archive = state.archive;
  if (kit.racket !== BASE_RACKET_V1 || archive?.mode !== 'sport-stable' || !archive.owned.includes(BASE_RACKET_V1)) return;
  if (archive.racketChoiceV1 === undefined) return BASE_RACKET_V1;
  const offer = readRacketChoiceV1(archive.racketChoiceV1, archive);
  if (!offer || rpg.earnedSets[offer.seq - 1] !== offer.matchId) return;
  return offer.selected ?? BASE_RACKET_V1;
}

/** Project both persistent slices before the existing authority commits them together once.
 * Caller also binds the review to a current authenticated ordinary Live reservation context.
 * Legacy omitted technique is not equivalent to an explicit request for ordinary shots only. */
export function projectMatchRecipe(state: DeltaState, rpg: RpgState, recipe: MatchRecipe, sideAvailable: boolean,
  fluency?: SpecializationFluency): {state: DeltaState; rpg: RpgState} | undefined {
  if (!ordinaryCollectionFittingAvailable(state) || state.archive?.mode !== 'sport-stable') return;
  const review = reviewRecipeKit(state, recipe, sideAvailable);
  if (review.kind !== 'ready') return;
  if (recipe.racketModel !== undefined && recipeRacketModel(state, rpg, recipe.kit) !== recipe.racketModel) return;
  let nextRpg = rpg;
  if (recipe.technique !== undefined && recipe.technique !== recipeTechnique(rpg)) {
    if (recipe.technique === 'none') {
      if (nextRpg.activeAngle) nextRpg = toggleAngle(nextRpg);
      if (nextRpg.activeNetRush) nextRpg = toggleNetRush(nextRpg);
    } else if (recipe.technique === 'rush') {
      nextRpg = applyLiveSpecialization(rpg, 'rush', fluency?.rush === true);
    } else return; // Wave 3 does not activate unapproved Water/dual recipes.
    if (recipeTechnique(nextRpg) !== recipe.technique || availableSp(nextRpg) < 0) return;
  }
  const nextState = review.kit === 'review' ? applyKitFitting(state, review.fitting.fitting) : state;
  if (review.kit === 'review' && nextState === state) return;
  return {state:nextState, rpg:nextRpg};
}

/** Older preparation stays backward compatible. An extended slot is unavailable
 * outside the full recipe authority, and every stored field must still resolve. */
export function reviewMatchRecipe(state: DeltaState, recipe: MatchRecipe, sideAvailable: boolean,
  rpg?: RpgState, fluency?: SpecializationFluency): RecipeReview {
  const review = reviewRecipeKit(state, recipe, sideAvailable);
  if (review.kind === 'stale') return review;
  return (recipe.technique !== undefined || recipe.racketModel !== undefined || rpg) &&
    (!rpg || !projectMatchRecipe(state, rpg, recipe, sideAvailable, fluency)) ? {kind:'stale', recipe} : review;
}

export const sameRecipe = (a: MatchRecipe | undefined, b: MatchRecipe | undefined) => Boolean(a && b &&
  a.plan === b.plan && a.side === b.side && (!Object.keys(a.kit).length || ARCHIVE_SLOTS.every(slot => a.kit[slot] === b.kit[slot])) &&
  (a.technique === undefined || a.technique === b.technique) && (a.racketModel === undefined || a.racketModel === b.racketModel));

/** Consolidate plan + side into one preference write; a second spread of old setup would undo the plan. */
export function recipePreparationUpdate(preparation: PreparationTarget | undefined, prepared: boolean,
  preserve: boolean, sides: boolean, plan: MatchPlan, side: MatchRecipe['side']): PreparationTarget | undefined {
  if (!preparation || !prepared || !preserve) return;
  return { ...preparation, plan, ...(sides && preparation.development === 'live' ? { side } : {}) };
}
