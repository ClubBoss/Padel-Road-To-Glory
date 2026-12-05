import {ACTIVITIES_CATALOG} from '../../content/catalogs/gameCatalog';
import {startActivity,enqueueActivity,processClockTick} from '../engine';
import {canPlayLocalFixture,nextLocalFixture,needsSeasonPreparation} from '../match/localLeague';
import type {AthleteState,ReadinessState} from '../types';
export type PreparationMode='quick'|'fresh';
export interface PreparationPlan {mode:PreparationMode;activities:string[];seconds:number;readiness:ReadinessState;}
const recovery=['eat_pantry_bowl','rest_stretch_walk','rest_bed_recovery'] as const;
function meets(s:AthleteState,mode:PreparationMode){
  return !canPlayLocalFixture(s,nextLocalFixture(s).id)&&(mode==='quick'||(s.readiness.energy>=65&&s.readiness.nutrition>=55&&s.readiness.fatigue<=35));
}
/** Preview at most three free actions using the actual deterministic engine, on a disposable state. */
export function preparationPlan(state:AthleteState,mode:PreparationMode,nowMs=state.lastTickAtMs):PreparationPlan|undefined{
  if(!state.careerStarted||state.league.totalPlayed<3||state.activeActivity||state.activityQueue.length||meets(state,mode))return undefined;
  let best:PreparationPlan|undefined;
  function visit(s:AthleteState,ids:string[],seconds:number){
    if(ids.length&&meets(s,mode)){
      if(!best||seconds<best.seconds)best={mode,activities:ids,seconds,readiness:s.readiness};
      return;
    }
    if(ids.length>=3||(best&&seconds>=best.seconds))return;
    const options:string[]=[...recovery];
    if(needsSeasonPreparation(s)) options.push('train_wall_drills');
    for(const id of options){
      const act=ACTIVITIES_CATALOG[id]!;
      if(act.costCents!==0)continue;
      const started=startActivity(s,id,nowMs+seconds*1000);
      if(started.error||!started.state.activeActivity)continue;
      const next=processClockTick(started.state,started.state.activeActivity.endsAtMs);
      visit(next,[...ids,id],seconds+started.state.activeActivity.durationMs/1000);
    }
  }
  visit(state,[],0);return best;
}
export function startPreparationPlan(state:AthleteState,mode:PreparationMode,nowMs:number):{state:AthleteState;error?:string}{
  if(mode!=='quick'&&mode!=='fresh')return {state,error:'Unknown preparation plan.'};
  const plan=preparationPlan(state,mode,nowMs);
  if(!plan)return {state,error:'No matching preparation plan right now.'};
  let result=startActivity(state,plan.activities[0]!,nowMs);
  if(result.error)return {state,error:result.error};
  for(const id of plan.activities.slice(1)){
    result=enqueueActivity(result.state,id,nowMs);
    if(result.error)return {state,error:result.error};
  }
  return result;
}

export interface QuickRecoveryPlan {
  activities: string[];
  seconds: number;
  readiness: ReadinessState;
}

function isComfortablyRecovered(s: AthleteState): boolean {
  return (
    s.readiness.energy >= 60 &&
    s.readiness.nutrition >= 50 &&
    s.readiness.fatigue <= 38
  );
}

/**
 * Cozy 1-tap recovery available from Match 0 onward whenever the athlete is
 * tired, hungry, sore, or blocked from competing. Never spends cash and never
 * exceeds the legal 3-step (active + 2 queue) boundary.
 */
export function quickRecoveryPlan(
  state: AthleteState,
  nowMs = state.lastTickAtMs,
): QuickRecoveryPlan | undefined {
  if (state.activeActivity || state.activityQueue.length > 0) return undefined;
  const fixtureBlocked = Boolean(canPlayLocalFixture(state, nextLocalFixture(state).id));
  const needsCare =
    fixtureBlocked ||
    state.readiness.energy < 48 ||
    state.readiness.nutrition < 38 ||
    state.readiness.fatigue >= 52;
  if (!needsCare || isComfortablyRecovered(state)) return undefined;

  let bestFull: QuickRecoveryPlan | undefined;
  let bestEligible: QuickRecoveryPlan | undefined;

  function visit(s: AthleteState, ids: string[], seconds: number) {
    if (ids.length > 0) {
      if (isComfortablyRecovered(s)) {
        if (!bestFull || seconds < bestFull.seconds) {
          bestFull = { activities: ids, seconds, readiness: s.readiness };
        }
        return;
      }
      const eligible =
        s.readiness.energy >= 28 &&
        s.readiness.nutrition >= 24 &&
        s.readiness.fatigue <= 65;
      if (eligible && (!bestEligible || seconds < bestEligible.seconds)) {
        bestEligible = { activities: ids, seconds, readiness: s.readiness };
      }
    }
    if (ids.length >= 3 || (bestFull && seconds >= bestFull.seconds)) return;
    for (const id of recovery) {
      const act = ACTIVITIES_CATALOG[id]!;
      if (act.costCents !== 0) continue;
      const started = startActivity(s, id, nowMs + seconds * 1000);
      if (started.error || !started.state.activeActivity) continue;
      const next = processClockTick(started.state, started.state.activeActivity.endsAtMs);
      visit(next, [...ids, id], seconds + started.state.activeActivity.durationMs / 1000);
    }
  }

  visit(state, [], 0);
  return bestFull ?? bestEligible;
}

export function startQuickRecovery(
  state: AthleteState,
  nowMs: number,
): { state: AthleteState; plan?: QuickRecoveryPlan; error?: string } {
  const plan = quickRecoveryPlan(state, nowMs);
  if (!plan) return { state, error: 'You are already feeling fresh.' };
  let result = startActivity(state, plan.activities[0]!, nowMs);
  if (result.error) return { state, error: result.error };
  for (const id of plan.activities.slice(1)) {
    result = enqueueActivity(result.state, id, nowMs);
    if (result.error) return { state, error: result.error };
  }
  return { state: result.state, plan };
}
