import type { PracticeEvent, RehearsalAimRisk } from './simulation';

export interface A633ReachVisual {
  readonly groundReach:number;
  readonly preparation:number;
  readonly phase:'preparing'|'committed';
  readonly intent:'pressure'|'lob'|'placed';
  /** Career World: 1 at the moment the charge became full, then down to 0. */
  readonly flash?:number;
}
type CommandPhase = 'holding'|'committed'|'release';

/** Pose and footprint use only the actual current reach and accrued preparation.
 * Commitment locks the stroke's value; it neither fills nor predicts contact. */
export function buildA633ReachVisual(input:{
  groundReach:number; preparation?:number; strokePreparation?:number; commandPhase?:CommandPhase; aimY?:number;
}):A633ReachVisual|undefined {
  const {groundReach,commandPhase,aimY}=input;
  if (!Number.isFinite(groundReach) || groundReach<=0 ||
      (commandPhase!=='holding' && commandPhase!=='committed')) return;
  const preparation=commandPhase==='committed'?input.strokePreparation:input.preparation;
  if (preparation===undefined || !Number.isFinite(preparation) || preparation<0 || preparation>1 ||
      (commandPhase==='holding' && preparation===0)) return;
  return {groundReach,preparation,phase:commandPhase==='committed'?'committed':'preparing',
    intent:aimY && Number.isFinite(aimY)?aimY>0?'lob':'pressure':'placed'};
}

export function a633CancelCue(input:{
  tick:number;cancelledAt?:number;active:boolean;phase:string;priority:boolean;commandPhase?:CommandPhase;
}):boolean {
  return input.active && input.phase==='live' && !input.priority &&
    input.commandPhase!=='holding' && input.commandPhase!=='committed' &&
    input.cancelledAt!==undefined && input.tick>=input.cancelledAt && input.tick-input.cancelledAt<32;
}

/** The actual explicit contact owns this short, unanimated indication. The
 * incoming/target data is the recorded shot, never the current aim preview.
 * Another athlete's contact, point completion, pause or new windup supersedes it. */
export function a633ContactRiskVisual(input:{
  active:boolean; phase:string; pace:number; priority:boolean; tick:number; visibleAfter:number;
  commandPhase?:CommandPhase; risk?:RehearsalAimRisk; events:readonly PracticeEvent[];
}): RehearsalAimRisk|undefined {
  const {risk,tick}=input;
  if(!input.active || input.phase!=='live' || input.pace!==1 || input.priority ||
    input.commandPhase==='holding' || input.commandPhase==='committed' || !risk ||
    risk.tick<=input.visibleAfter || tick<risk.tick || tick-risk.tick>=32 ||
    ![risk.aim.x,risk.aim.z,risk.lateralHalfSpan,risk.depthHalfSpan].every(Number.isFinite) ||
    risk.lateralHalfSpan<=0 || risk.depthHalfSpan<=0) return;
  for(let i=input.events.length-1;i>=0 && input.events[i]!.tick>=risk.tick;i--){
    const event=input.events[i]!;
    if(event.kind==='point' || event.kind==='serve' || event.kind==='whiff')return;
    if(event.kind!=='stroke')continue;
    return event.tick===risk.tick && event.actor==='alex' && event.incoming>0 && event.requested && event.resolved && event.resolved!=='auto' &&
      event.target?.x===risk.aim.x && event.target?.z===risk.aim.z ? risk : undefined;
  }
}

/** Actual contact narration (lob/recovery/technique) may coexist: the spread
 * lives under the court actors, not in the HUD. Fault or terminal priority wins. */
export const blocksA633SpatialRisk=(cue?:string)=>
  cue!==undefined && ['fault','winner','recoveryWin','whiff','swingOutOfReach','swingNotPlayable','netTouch'].includes(cue);
