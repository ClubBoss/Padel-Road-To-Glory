import { deserializeDelta } from '../w19/deltaStorage';
import stages from './stageSetups.json';
import { setupBuilds, sportingSetupFromCareer, type SportingSetup } from './sportingSetup';
import type { Builds } from './simulation';

/** B+ archive save keys (read only here: this route never writes any save). */
const ARCHIVE_KEYS = ['padel_road_to_glory_experiment_bplus_sport_career_consolidation_v1', 'padel_road_to_glory_experiment_bplus_sport_refinement_v1',
  'padel_road_to_glory_experiment_bplus_archive_v1_sport-stable', 'padel_road_to_glory_experiment_bplus_archive_v1_focus'];
export const STAGE_IDS = ['early', 'intermediate', 'advanced'] as const;
export type StageId = typeof STAGE_IDS[number];

export interface LoadedSetup { setup: SportingSetup; builds: Builds; source: 'career' | StageId }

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
