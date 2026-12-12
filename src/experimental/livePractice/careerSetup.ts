import { deserializeDelta } from '../w19/deltaStorage';
import stages from './stageSetups.json';
import { setupBuilds, sportingSetupFromCareer, type SportingSetup } from './sportingSetup';
import { DELTA_ARENA_EVENTS, DELTA_PLANS, type DeltaArenaEvent } from '../w19/deltaEngine';
import type { MatchPlan } from '../../core/match/rallyTrace';
import { careerVariant } from '../v8c/variant';
import { mapNativeArchiveToEquipmentLoadout, type EquipmentLoadout } from '../integratedMatch/contract';
import type { Builds } from './simulation';

/** B+ archive save keys (read only here: this route never writes any save). */
const ARCHIVE_KEYS = ['padel_road_to_glory_experiment_bplus_sport_career_consolidation_v1', 'padel_road_to_glory_experiment_bplus_sport_refinement_v1',
  'padel_road_to_glory_experiment_bplus_archive_v1_sport-stable', 'padel_road_to_glory_experiment_bplus_archive_v1_focus'];
export const STAGE_IDS = ['early', 'intermediate', 'advanced'] as const;
export type StageId = typeof STAGE_IDS[number];

export interface LoadedSetup { setup: SportingSetup; builds: Builds; source: 'career' | StageId; equipment?: EquipmentLoadout }

/** Frozen representative setups generated from real B+ careers (see scripts/sporting-setup.ts). */
export function stageSetup(stage: StageId): LoadedSetup {
  const setup = (stages as unknown as Record<StageId, SportingSetup>)[stage];
  return { setup, builds: setupBuilds(setup), source: stage };
}

/** The player's actual B+ career, read-only. Returns null when there is no verifiable save. */
export function careerSetup(storage: Pick<Storage, 'getItem'> = localStorage, extraKey?: string): LoadedSetup | null {
  for (const key of extraKey ? [extraKey, ...ARCHIVE_KEYS] : ARCHIVE_KEYS) {
    const raw = storage.getItem(key);
    const career = raw ? deserializeDelta(raw) : null;
    const setup = career && sportingSetupFromCareer(career);
    if (setup) return { setup, builds: setupBuilds(setup), source: 'career' };
  }
  return null;
}

export function loadSetup(param: string | null, saveKey?: string | null): LoadedSetup | null {
  if (param === 'career') return careerSetup(localStorage, saveKey ?? undefined);
  return (STAGE_IDS as readonly string[]).includes(param ?? '') ? stageSetup(param as StageId) : null;
}

/** Player-facing route reads only the same B+ namespace as the root entry. */
export function unifiedCareerSetup(query: URLSearchParams): LoadedSetup | null {
  try {
    const raw = localStorage.getItem(careerVariant('?sportfirst=bplus-sport-hybrid-art').key);
    const career = raw && deserializeDelta(raw);
    if (!career) return null;
    const plan = query.get('plan') as MatchPlan;
    const arenaEvent = query.get('cup') as DeltaArenaEvent;
    const setup = sportingSetupFromCareer(career, DELTA_PLANS.includes(plan) ? plan : 'balanced', {
      ordinaryName: query.get('rival') ?? undefined,
      arenaEvent: DELTA_ARENA_EVENTS.includes(arenaEvent) ? arenaEvent : undefined,
      elite: query.get('elite') === '1',
    });
    return setup ? { setup, builds: setupBuilds(setup), source: 'career', equipment: mapNativeArchiveToEquipmentLoadout(career.draft?.archiveLoadout ?? career.archive?.equipped) } : null;
  } catch {
    return null;
  }
}

/**
 * Seed of the n-th kernel point of an unsettled practice set or match. Run 0 keeps the historical `16 + 7n` sequence;
 * each rematch moves to a disjoint sequence, so Auto does not replay the previous set point for point.
 */
export function pointSeed(pointIndex: number, rematch = 0): number {
  return 16 + pointIndex * 7 + rematch * 100003;
}

/**
 * Exhibition rematch of a career setup: a new slot, so recorder-owned seeds differ, while the record still verifies by
 * replay. A rematch slot is never the career's pending slot, so it cannot be settled as that match.
 */
export function rematchSetup<T extends { readonly seed: string }>(setup: T, rematch: number): T {
  return rematch > 0 ? { ...setup, seed: setup.seed + ':rematch:' + rematch } : setup;
}
