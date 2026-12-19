import { creditEffort, DEVELOPMENT_CAP, effortProgress, HOME_MS, homeCredit, validDrillId,
  type EffortCurve } from '../v10c/development';
import type { DeltaState } from '../w19/deltaEngine';
import { preparationChoice, sameOrdinaryLivePreparation, type PreparationTarget } from './rematchPreparation';

type Mark = Readonly<{
  version:1; id:string; target:PreparationTarget; before:number;
  rank:number; effort:number; resultingEffort:number;
}>;

const key=(scope:string)=>scope+':late-movement-review-v1';
const nonnegative=(n:unknown):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0;

export function readLateMovement(scope?:string, storage?:Pick<Storage,'getItem'>):Mark|undefined {
  if (!scope) return;
  try {
    const x=JSON.parse((storage ?? window.sessionStorage).getItem(key(scope))??'null') as Mark|null;
    if (x?.version===1 && validDrillId(x.id) && nonnegative(x.before) && nonnegative(x.rank) &&
        x.before<=x.rank && x.rank<=DEVELOPMENT_CAP && nonnegative(x.effort) && x.effort>0 && nonnegative(x.resultingEffort) &&
        x.target?.development==='live' && x.target.champion===false && x.target.plan &&
        typeof x.target.rival==='string' && nonnegative(x.target.career) && nonnegative(x.target.seq) && nonnegative(x.target.frontier)) return x;
  } catch { /* This hint never grants training credit. */ }
}

export function rememberLateMovement(scope:string,mark:Mark,storage?:Pick<Storage,'setItem'>) {
  try { (storage ?? window.sessionStorage).setItem(key(scope),JSON.stringify(mark)); }
  catch { /* Actual development survives without the hint. */ }
}

/** The existing authority-issued Short Home tag, not another type of training or a clock write. */
export function linkedMovementStart(before:DeltaState, after:DeltaState|undefined, target:PreparationTarget, id:string,
  curve?:EffortCurve):Mark|undefined {
  const program=after?.development?.home;
  if (!after || !validDrillId(id) || program?.drillId!==id || program.axis!=='agility' || program.durationMs!==HOME_MS ||
      before.development?.home || before.development?.coach || before.training ||
      !preparationChoice(before,target,true,true) || !preparationChoice(after,target,true,true)) return;
  const effort=homeCredit(after,'agility',false,curve);
  const projected=creditEffort(after,'agility',effort,curve);
  return {version:1,id,target,before:before.athlete.axes.agility,rank:projected.athlete.axes.agility,effort,
    resultingEffort:effortProgress(projected,'agility',curve).effort};
}

export function lateMovementEffect(state:DeltaState,target:PreparationTarget|undefined,mark:Mark|undefined,curve?:EffortCurve) {
  if (!mark || !target || !sameOrdinaryLivePreparation(mark.target,target) || !preparationChoice(state,target,true,true)) return;
  const program=state.development?.home;
  if (program?.drillId===mark.id && program.axis==='agility' && program.durationMs===HOME_MS)
    return {kind:'active',paused:program.paused || Boolean(state.development?.coach)} as const;
  if (program || state.development?.coach || state.training) return;
  const receipt=state.development?.homeCompletion;
  if (!receipt || receipt.id!==mark.id || receipt.axis!=='agility' || receipt.career!==target.career || receipt.seq!==target.seq ||
      state.athlete.axes.agility!==mark.rank || effortProgress(state,'agility',curve).effort!==mark.resultingEffort)
    return {kind:'uncredited'} as const;
  return {kind:'completed',before:mark.before,rank:mark.rank,effort:mark.effort} as const;
}
