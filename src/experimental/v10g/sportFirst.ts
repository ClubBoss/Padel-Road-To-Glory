import { initializeEquipment, enableTargetResearch } from '../v10b/rewards';
import { enableArchitectureResearch } from '../v10b/architectureResearch';
import { initializeDevelopment } from '../v10c/development';
import { initializeFunctionalWorld } from '../v10d/career';
import { createDelta, type DeltaState } from '../w19/deltaEngine';

/** Explicit fresh-career challenger; never imports or converts a prior save. */
export function createSportFirst(now:number):DeltaState {
  const base=initializeFunctionalWorld(initializeDevelopment(initializeEquipment(createDelta(now))));
  return {...enableTargetResearch(enableArchitectureResearch(base,'fixed'),52,true),eliteCalibration:'sport-first-v1' as const};
}
