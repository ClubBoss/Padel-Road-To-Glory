import {contentBlocksLivingTraining} from '../livingHome/activity';
import type { DeltaState } from '../w19/deltaEngine';
import type { IncState } from '../incrementalV02/state';
import type { Readiness } from '../livingHome/demands';
import { drillsAt, livingLevel, LIVING_CAP, type DrillId } from '../livingHome/rules';
import type { ReturnSummary } from './returnSummary';

export type ReturnWorkout = Readonly<{ drill:DrillId; label:string; detail:string }>;
const NAMES={power:'Power',agility:'Agility',control:'Control',endurance:'Endurance'} as const;
/** Use only an exactly observed, completed away workout, a rested athlete and
 * the real next event's unmet body requirement. Never restart training by itself. */
export function returnWorkoutOf(state:DeltaState, inc:IncState|undefined, returning:ReturnSummary|undefined, need:Readiness|undefined):ReturnWorkout|undefined {
  const living=state.livingV1;
  if(!inc||contentBlocksLivingTraining({delta:state,inc})||!returning||returning.seen||!returning.lines.some(line=>line.id==='training')||
    !living||living.now||living.tired||living.energyMs<=0||living.last?.end!=='tired'||state.draft||state.tour?.active||
    !need||need.body>=need.ask.body||livingLevel(state,need.weakest)!==need.body||need.body>=LIVING_CAP)return;
  // Target just the missing attribute first, rather than recommending a
  // previous workout that already met its requirement. All home locks stay.
  const drill=drillsAt(inc.tier).filter(d=>d.axes.includes(need.weakest)).sort((a,b)=>a.axes.length-b.axes.length)[0];
  return drill?{drill:drill.id,label:`Train ${drill.name}`,detail:`${NAMES[need.weakest]} ${need.body}/${need.ask.body} for the next big match`}:undefined;
}
