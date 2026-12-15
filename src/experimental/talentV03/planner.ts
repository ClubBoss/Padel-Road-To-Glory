// Pure versioned V0.3 talent planner, prerequisite evaluator, and Duet progression bridge.
// Zero side effects on CandidateSave, sporting physics, Endurance, or economic formulas.

import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import {
  angleAccess,
  availableSp,
  axes,
  level,
  permanentRank,
  thresholds,
  type RpgState,
} from '../../lib/legacies/progression';
import { archiveBonus } from '../bplus/archive';
import { careerPartnerEligible } from '../v10d/career';
import type { DeltaState } from '../w19/deltaEngine';
import {
  ACTIVE_LOADOUT_CAP,
  TALENT_GRAPH_V1,
  TALENT_SCHEMA_VERSION,
  findTalentNode,
  type FamilyId,
  type TalentGraphConfigV1,
  type TalentNodeDef,
} from './schema';

export interface TalentBuildStateV1 {
  readonly version: typeof TALENT_SCHEMA_VERSION;
  /** Preview nodes currently funded by the separate V0.3 Talent Point budget. */
  readonly allocatedIds: readonly string[];
  /** Techniques learned permanently (never erased by unequipping or between-match respec, per D19). */
  readonly learnedIds: readonly string[];
  /** Preview techniques currently slotted into the limited active loadout. */
  readonly equippedIds: readonly string[];
  /** Count of between-match preview respecs performed. */
  readonly respecCount: number;
}

export type TalentStorageLoadResult =
  | { readonly status: 'empty'; readonly state: TalentBuildStateV1 }
  | { readonly status: 'loaded'; readonly state: TalentBuildStateV1 }
  | { readonly status: 'unknown_future_version'; readonly version: number; readonly state: TalentBuildStateV1 }
  | { readonly status: 'invalid'; readonly state: TalentBuildStateV1 };

export const freshTalentBuildV1 = (): TalentBuildStateV1 => ({
  version: TALENT_SCHEMA_VERSION,
  allocatedIds: [],
  learnedIds: [],
  equippedIds: [],
  respecCount: 0,
});

export function isUnknownFutureTalentVersion(raw: unknown): number | null {
  if (!raw || typeof raw !== 'object') return null;
  const v = (raw as { version?: unknown }).version;
  return typeof v === 'number' && Number.isSafeInteger(v) && v > TALENT_SCHEMA_VERSION ? v : null;
}

export function validTalentBuildStateV1(
  raw: unknown,
  graph: TalentGraphConfigV1 = TALENT_GRAPH_V1,
): raw is TalentBuildStateV1 {
  if (!raw || typeof raw !== 'object') return false;
  const x = raw as TalentBuildStateV1;
  if (x.version !== TALENT_SCHEMA_VERSION) return false;
  if (!Number.isSafeInteger(x.respecCount) || x.respecCount < 0) return false;
  const validUniqueIds = (xs: unknown): xs is readonly string[] =>
    Array.isArray(xs) &&
    xs.every(id => typeof id === 'string' && Boolean(findTalentNode(id, graph))) &&
    new Set(xs).size === xs.length;
  if (!validUniqueIds(x.allocatedIds) || !validUniqueIds(x.learnedIds) || !validUniqueIds(x.equippedIds)) return false;
  // Concept preview state never hijacks a live-bound node as a preview allocation/slot.
  if (x.allocatedIds.some(id => findTalentNode(id, graph)?.effectKind !== 'concept_preview')) return false;
  if (x.learnedIds.some(id => {
    const n = findTalentNode(id, graph);
    return !n || n.effectKind !== 'concept_preview' || n.loadoutSlots === 0;
  })) return false;
  if (x.equippedIds.length > graph.loadoutCap) return false;
  // Equipped preview techniques must be both learned and currently allocated.
  return x.equippedIds.every(id => x.learnedIds.includes(id) && x.allocatedIds.includes(id));
}

export function parseTalentBuildState(
  serialized: string | null | undefined,
  graph: TalentGraphConfigV1 = TALENT_GRAPH_V1,
): TalentStorageLoadResult {
  if (!serialized) return { status: 'empty', state: freshTalentBuildV1() };
  try {
    const parsed: unknown = JSON.parse(serialized);
    const future = isUnknownFutureTalentVersion(parsed);
    if (future !== null) return { status: 'unknown_future_version', version: future, state: freshTalentBuildV1() };
    if (validTalentBuildStateV1(parsed, graph)) return { status: 'loaded', state: parsed };
    return { status: 'invalid', state: freshTalentBuildV1() };
  } catch {
    return { status: 'invalid', state: freshTalentBuildV1() };
  }
}

// candidateSave.identity is the validated creation timestamp. Never adopt unscoped drafts.
export function talentScope(namespace: string, delta: DeltaState): string {
  return JSON.stringify([namespace, String(delta.athlete.createdAtMs)]);
}

export function storageKeyForTalentPreview(namespace: string): string {
  return `${namespace}:talent-v03-preview-v1`;
}

export function readPreviewSnapshot(namespace: string): string | null | undefined {
  try {
    return globalThis.localStorage?.getItem(storageKeyForTalentPreview(namespace));
  } catch {
    return undefined;
  }
}

export function loadIsolatedTalentPreview(
  namespace: string,
  graph: TalentGraphConfigV1 = TALENT_GRAPH_V1,
): TalentStorageLoadResult {
  return parseTalentBuildState(readPreviewSnapshot(namespace), graph);
}

// Refuse to overwrite another tab's edit, deleted data or an unsupported schema.
export function saveIsolatedTalentPreview(namespace: string, state: TalentBuildStateV1, expected: string | null = null): boolean {
  try {
    const current = readPreviewSnapshot(namespace);
    if (current !== expected || (current !== null && parseTalentBuildState(current).status !== 'loaded')) return false;
    globalThis.localStorage.setItem(storageKeyForTalentPreview(namespace), JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function previewFitsCareer(plan: TalentBuildStateV1, rpg: RpgState, delta: DeltaState): boolean {
  if (!validTalentBuildStateV1(plan)) return false;
  const budget = talentBudgetOf(rpg, plan);
  if (budget.spentTp > budget.earnedTp) return false;
  for (const id of plan.allocatedIds) {
    const node = findTalentNode(id)!;
    const check = evaluateNode(node, rpg, delta, plan);
    if (!check.statsMet || !check.parentsMet || (node.loadoutSlots && !check.learned)) return false;
  }
  // A respec keeps knowledge, not allocations. Check each inactive path separately,
  // never charge the sum of mutually exclusive historical builds.
  return plan.learnedIds.every(id => {
    if (plan.allocatedIds.includes(id)) return true;
    if (!plan.respecCount) return false;
    const path = new Set<string>();
    function visit(key: string): boolean {
      if (path.has(key)) return true;
      const node = findTalentNode(key);
      if (!node) return false;
      if (node.liveBinding === 'soft_angle') return rpg.learnedAngle;
      path.add(key);
      return (!node.loadoutSlots || plan.learnedIds.includes(key)) &&
        evaluateNode(node, rpg, delta, plan).statsMet && node.requiresNodes.every(visit);
    }
    return visit(id) && talentBudgetOf(rpg, { ...plan, allocatedIds: [...path] }).spentTp <= budget.earnedTp;
  });
}

/** Permanent athlete ranks across all 4 families (base + allocated + drill effort; kit bonuses excluded). */
export function permanentAxesOf(rpg: RpgState, delta: DeltaState): Readonly<Record<FamilyId, number>> {
  return {
    power: delta.athlete.axes.power + permanentRank(rpg, 'power'),
    agility: delta.athlete.axes.agility + permanentRank(rpg, 'agility'),
    control: delta.athlete.axes.control + permanentRank(rpg, 'control'),
    endurance: permanentRank(rpg, 'endurance'),
  };
}

/** Temporary kit bonuses shown transparently as non-prerequisite stats. */
export function kitBonusOf(delta: DeltaState): Readonly<Record<FamilyId, number>> {
  const gear = archiveBonus(delta.archive?.equipped ?? {});
  return {
    power: gear.power,
    agility: gear.agility,
    control: gear.control,
    endurance: 0,
  };
}

export interface TalentBudget {
  /** Earned Talent Points in the separate V0.3 budget (1 per earned Athlete level). */
  readonly earnedTp: number;
  readonly spentTp: number;
  readonly freeTp: number;
  /** Current live SP budget (unchanged legacy rule: shared by attribute allocation & live Soft Angle). */
  readonly liveLevel: number;
  readonly liveFreeSp: number;
  readonly nextLevelXp?: number;
  readonly currentXp: number;
}

export function talentBudgetOf(
  rpg: RpgState,
  plan: TalentBuildStateV1,
  graph: TalentGraphConfigV1 = TALENT_GRAPH_V1,
): TalentBudget {
  const liveLevel = level(rpg);
  const earnedTp = liveLevel;
  const spentTp = plan.allocatedIds.reduce((sum, id) => sum + (findTalentNode(id, graph)?.talentPointCost ?? 0), 0);
  return {
    earnedTp,
    spentTp,
    freeTp: Math.max(0, earnedTp - spentTp),
    liveLevel,
    liveFreeSp: availableSp(rpg),
    nextLevelXp: thresholds[liveLevel],
    currentXp: rpg.xp,
  };
}

/** Active preview loadout clamped so the live Soft Angle slot always takes precedence inside the cap. */
export function effectivePreviewEquipped(
  rpg: RpgState,
  plan: TalentBuildStateV1,
  graph: TalentGraphConfigV1 = TALENT_GRAPH_V1,
): readonly string[] {
  const liveUsed = rpg.activeAngle && rpg.learnedAngle && angleAccess(rpg) ? 1 : 0;
  const maxPreview = Math.max(0, graph.loadoutCap - liveUsed);
  return plan.equippedIds.filter(id => plan.allocatedIds.includes(id) && plan.learnedIds.includes(id)).slice(0, maxPreview);
}

export interface LoadoutSummary {
  readonly cap: number;
  readonly liveSoftAngleActive: boolean;
  readonly previewEquippedIds: readonly string[];
  readonly usedSlots: number;
  readonly remainingSlots: number;
}

export function loadoutSummaryOf(
  rpg: RpgState,
  plan: TalentBuildStateV1,
  graph: TalentGraphConfigV1 = TALENT_GRAPH_V1,
): LoadoutSummary {
  const liveSoftAngleActive = Boolean(rpg.activeAngle && rpg.learnedAngle && angleAccess(rpg));
  const previewEquippedIds = effectivePreviewEquipped(rpg, plan, graph);
  const usedSlots = Number(liveSoftAngleActive) + previewEquippedIds.length;
  return {
    cap: graph.loadoutCap,
    liveSoftAngleActive,
    previewEquippedIds,
    usedSlots,
    remainingSlots: Math.max(0, graph.loadoutCap - usedSlots),
  };
}

export interface PermanentGap {
  readonly axis: FamilyId;
  readonly current: number;
  readonly required: number;
  readonly met: boolean;
}

export type NodeVisualState = 'equipped' | 'allocated' | 'learned_inactive' | 'ready' | 'locked';

export interface NodeEvaluation {
  readonly node: TalentNodeDef;
  readonly state: NodeVisualState;
  readonly allocated: boolean;
  readonly learned: boolean;
  readonly equipped: boolean;
  readonly statChecks: readonly PermanentGap[];
  readonly statsMet: boolean;
  readonly missingParents: readonly string[];
  readonly parentsMet: boolean;
  readonly liveSetsMet: boolean;
  readonly budgetMet: boolean;
  readonly canActPrimary: boolean;
  readonly canEquipToggle: boolean;
  readonly loadoutFull: boolean;
}

function isParentSatisfied(parentId: string, rpg: RpgState, plan: TalentBuildStateV1): boolean {
  if (parentId === 'water_soft_angle') return rpg.learnedAngle;
  return plan.allocatedIds.includes(parentId);
}

export function evaluateNode(
  node: TalentNodeDef,
  rpg: RpgState,
  delta: DeltaState,
  plan: TalentBuildStateV1,
  graph: TalentGraphConfigV1 = TALENT_GRAPH_V1,
): NodeEvaluation {
  const inMatch = Boolean(delta.draft);
  const perm = permanentAxesOf(rpg, delta);
  const budget = talentBudgetOf(rpg, plan, graph);
  const loadout = loadoutSummaryOf(rpg, plan, graph);

  if (node.liveBinding === 'soft_angle') {
    const controlRank = permanentRank(rpg, 'control');
    const statChecks: PermanentGap[] = [{ axis: 'control', current: controlRank, required: 1, met: controlRank >= 1 }];
    const liveSetsMet = rpg.sets > 0;
    const access = angleAccess(rpg);
    const learned = rpg.learnedAngle;
    const equipped = Boolean(rpg.activeAngle && learned && access);
    const state: NodeVisualState = equipped ? 'equipped' : learned ? 'allocated' : access ? 'ready' : 'locked';
    const canActPrimary = !inMatch && (!learned ? access : equipped || budget.liveFreeSp > 0);
    return {
      node,
      state,
      allocated: learned,
      learned,
      equipped,
      statChecks,
      statsMet: controlRank >= 1,
      missingParents: [],
      parentsMet: true,
      liveSetsMet,
      budgetMet: !learned || equipped || budget.liveFreeSp > 0,
      canActPrimary,
      canEquipToggle: !inMatch && learned && (equipped || budget.liveFreeSp > 0),
      loadoutFull: false,
    };
  }

  const statChecks: PermanentGap[] = axes
    .filter(a => node.minPermanent[a] !== undefined)
    .map(axis => {
      const required = node.minPermanent[axis]!;
      return { axis, current: perm[axis], required, met: perm[axis] >= required };
    });
  const statsMet = statChecks.every(c => c.met);
  const missingParents = node.requiresNodes.filter(pid => !isParentSatisfied(pid, rpg, plan));
  const parentsMet = missingParents.length === 0;
  const allocated = plan.allocatedIds.includes(node.id);
  const learned = plan.learnedIds.includes(node.id);
  const equipped = loadout.previewEquippedIds.includes(node.id);
  const budgetMet = allocated || budget.freeTp >= node.talentPointCost;
  const loadoutFull = !equipped && node.loadoutSlots > 0 && loadout.remainingSlots < node.loadoutSlots;

  const state: NodeVisualState = equipped
    ? 'equipped'
    : allocated
      ? 'allocated'
      : learned
        ? 'learned_inactive'
        : statsMet && parentsMet && budgetMet
          ? 'ready'
          : 'locked';

  const canActPrimary = !inMatch && !allocated && statsMet && parentsMet && budgetMet;
  const canEquipToggle = !inMatch && allocated && learned && node.loadoutSlots > 0 && (equipped || !loadoutFull);

  return {
    node,
    state,
    allocated,
    learned,
    equipped,
    statChecks,
    statsMet,
    missingParents,
    parentsMet,
    liveSetsMet: true,
    budgetMet,
    canActPrimary,
    canEquipToggle,
    loadoutFull,
  };
}

/** Pure reducer: unlock/allocate a concept preview node with the separate V0.3 Talent Point budget. */
export function allocatePreviewNode(
  plan: TalentBuildStateV1,
  nodeId: string,
  rpg: RpgState,
  delta: DeltaState,
  graph: TalentGraphConfigV1 = TALENT_GRAPH_V1,
): TalentBuildStateV1 {
  const node = findTalentNode(nodeId, graph);
  if (!node || node.effectKind !== 'concept_preview') return plan;
  const ev = evaluateNode(node, rpg, delta, plan, graph);
  if (!ev.canActPrimary) return plan;

  const allocatedIds = [...plan.allocatedIds, node.id];
  const learnedIds =
    node.loadoutSlots > 0 && !plan.learnedIds.includes(node.id)
      ? [...plan.learnedIds, node.id]
      : plan.learnedIds;
  const loadout = loadoutSummaryOf(rpg, plan, graph);
  const shouldAutoEquip =
    node.loadoutSlots > 0 &&
    !plan.equippedIds.includes(node.id) &&
    loadout.remainingSlots >= node.loadoutSlots;
  const equippedIds = shouldAutoEquip
    ? [...effectivePreviewEquipped(rpg, plan, graph), node.id]
    : plan.equippedIds;

  return { ...plan, allocatedIds, learnedIds, equippedIds };
}

/** Pure reducer: toggle an already-allocated & learned preview technique inside the limited active loadout. */
export function togglePreviewLoadout(
  plan: TalentBuildStateV1,
  nodeId: string,
  rpg: RpgState,
  delta: DeltaState,
  graph: TalentGraphConfigV1 = TALENT_GRAPH_V1,
): TalentBuildStateV1 {
  if (delta.draft) return plan;
  const node = findTalentNode(nodeId, graph);
  if (!node || node.effectKind !== 'concept_preview' || node.loadoutSlots === 0) return plan;
  if (!plan.allocatedIds.includes(node.id) || !plan.learnedIds.includes(node.id)) return plan;

  const currentEquipped = effectivePreviewEquipped(rpg, plan, graph);
  if (currentEquipped.includes(node.id)) {
    return { ...plan, equippedIds: currentEquipped.filter(id => id !== node.id) };
  }
  const loadout = loadoutSummaryOf(rpg, plan, graph);
  if (loadout.remainingSlots < node.loadoutSlots) return plan;
  return { ...plan, equippedIds: [...currentEquipped, node.id] };
}

/**
 * Pure reducer: between-match respecialization candidate option.
 * Blocked during an active match (`delta.draft`). Refunds all preview Talent Points and clears
 * preview loadout slots while strictly preserving once-learned techniques (`learnedIds`).
 */
export function respecTalentBetweenMatches(plan: TalentBuildStateV1, delta: DeltaState): TalentBuildStateV1 {
  if (delta.draft || (plan.allocatedIds.length === 0 && plan.equippedIds.length === 0)) return plan;
  return {
    ...plan,
    allocatedIds: [],
    equippedIds: [],
    respecCount: plan.respecCount + 1,
  };
}

export interface BuildIdentity {
  readonly kind: 'unformed' | 'specialist' | 'hybrid' | 'balanced';
  readonly families: readonly FamilyId[];
  readonly label: { readonly en: string; readonly ru: string };
}

const FAMILY_LABELS: Record<FamilyId, { en: string; ru: string }> = {
  power: { en: 'Fire', ru: 'Огонь' },
  agility: { en: 'Air', ru: 'Воздух' },
  control: { en: 'Water', ru: 'Вода' },
  endurance: { en: 'Earth', ru: 'Земля' },
};

/** Derives a compact, truthful specialization / hybrid build label from active nodes + live Soft Angle. */
export function buildIdentityOf(
  rpg: RpgState,
  plan: TalentBuildStateV1,
  graph: TalentGraphConfigV1 = TALENT_GRAPH_V1,
): BuildIdentity {
  const weights: Record<FamilyId, number> = { power: 0, agility: 0, control: 0, endurance: 0 };
  if (rpg.learnedAngle) weights.control += rpg.activeAngle ? 2 : 1;
  for (const id of plan.allocatedIds) {
    const node = findTalentNode(id, graph);
    if (!node) continue;
    if (node.family === 'hybrid') {
      for (const a of axes) {
        if (node.minPermanent[a] !== undefined) weights[a] += 1;
      }
    } else {
      weights[node.family] += node.talentPointCost;
    }
  }
  const active = axes.filter(a => weights[a] > 0).sort((a, b) => weights[b] - weights[a]);
  if (active.length === 0) {
    return { kind: 'unformed', families: [], label: { en: 'Open Build', ru: 'Свободный билд' } };
  }
  if (active.length === 1) {
    const fam = active[0]!;
    return {
      kind: 'specialist',
      families: [fam],
      label: { en: `${FAMILY_LABELS[fam].en} Specialist`, ru: `Школа: ${FAMILY_LABELS[fam].ru}` },
    };
  }
  if (active.length === 2) {
    const [a, b] = active as [FamilyId, FamilyId];
    return {
      kind: 'hybrid',
      families: [a, b],
      label: {
        en: `${FAMILY_LABELS[a].en} × ${FAMILY_LABELS[b].en} Hybrid`,
        ru: `Гибрид: ${FAMILY_LABELS[a].ru} × ${FAMILY_LABELS[b].ru}`,
      },
    };
  }
  return {
    kind: 'balanced',
    families: active,
    label: { en: 'Multi-School Hybrid', ru: 'Мультишкольный гибрид' },
  };
}

/** Reuse of Duet V0.2 progression PointNote logic (PEX-C10, unchanged rules). */
export const DUET_NEAR_CAP_LEVEL = 7;
export const DUET_MAX_LIVE_POINTS = thresholds.length;

export interface DuetPointGuidance {
  readonly level: number;
  readonly max: number;
  readonly free: number;
  readonly nearCap: boolean;
  readonly angle: 'equipped' | 'can-equip' | 'can-learn' | 'needs-point' | 'locked';
  readonly lastPointBlocksAngle: boolean;
  readonly untriedPartners: readonly string[];
  readonly trialQueued?: string;
}

export function duetPointGuidanceOf(rpg: RpgState, delta: DeltaState): DuetPointGuidance | null {
  const n = level(rpg);
  const free = availableSp(rpg);
  const nearCap = n >= DUET_NEAR_CAP_LEVEL;
  if (free === 0 && !nearCap) return null;
  const angle = rpg.activeAngle
    ? 'equipped'
    : rpg.learnedAngle
      ? (free > 0 ? 'can-equip' : 'needs-point')
      : angleAccess(rpg)
        ? 'can-learn'
        : 'locked';
  const untriedPartners =
    delta.cleared > 0
      ? Object.values(PARTNERS_CATALOG)
          .filter(
            p =>
              p.id !== delta.athlete.selectedPartnerId &&
              careerPartnerEligible(delta, p.id) &&
              !delta.athlete.story.pairHistory?.[p.id]?.played,
          )
          .map(p => p.name)
      : [];
  const trialQueued = delta.trialPartner
    ? Object.values(PARTNERS_CATALOG).find(p => p.id === delta.trialPartner)?.name
    : undefined;
  const lastPointBlocksAngle = n === DUET_MAX_LIVE_POINTS && free >= 1 && rpg.learnedAngle && !rpg.activeAngle;
  return {
    level: n,
    max: DUET_MAX_LIVE_POINTS,
    free,
    nearCap,
    angle,
    lastPointBlocksAngle,
    untriedPartners,
    trialQueued,
  };
}

export const TALENT_LOADOUT_CAP = ACTIVE_LOADOUT_CAP;
