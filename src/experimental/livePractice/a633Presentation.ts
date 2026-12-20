export interface A633ReachVisual {
  readonly groundReach:number;
  readonly preparation:number;
  readonly phase:'preparing'|'committed';
  readonly intent:'pressure'|'lob'|'placed';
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
