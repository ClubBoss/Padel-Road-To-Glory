import {freshRpg} from '../v10i/rpg';
import {freshKit} from '../v10h/athleteKit';
import { initializeEquipment, enableTargetResearch } from '../v10b/rewards';
import { enableArchitectureResearch } from '../v10b/architectureResearch';
import { initializeDevelopment } from '../v10c/development';
import { initializeFunctionalWorld } from '../v10d/career';
import { PERMANENT_REWARDS } from '../v10b/permanentRewards';
import { createDelta, type DeltaState } from '../w19/deltaEngine';
import { freshArchive, type ArchiveMode } from '../bplus/archive';

/** Explicit fresh-career challenger; never imports or converts a prior save. */
export function createSportFirst(now:number,permanent=false,athleteKit=false,causal:boolean|import('../../core/match/causalRally').SportingEngine=false):DeltaState {
  const base=initializeFunctionalWorld(initializeDevelopment(initializeEquipment(createDelta(now))));
  const s={...enableTargetResearch(enableArchitectureResearch(base,'fixed'),52,true),eliteCalibration:'sport-first-v1' as const};
  const baseRewards=permanent||athleteKit?{...s,equipment:{...s.equipment!,rewardPolicy:PERMANENT_REWARDS}}:s;
  return athleteKit?{...baseRewards,athleteKit:freshKit(),...(causal==='causal_v4'?{rpg:freshRpg()}:{}),...(causal?{sportingEngine:typeof causal==='string'?causal:'causal_v1' as const}:{})}:baseRewards;
}

export function createArchiveCareer(now: number, mode: ArchiveMode): DeltaState {
  return { ...createSportFirst(now, true, true, 'causal_v4'), archive: freshArchive(mode) };
}
