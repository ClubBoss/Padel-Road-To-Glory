import { EARTH_EFFORT, type CandidateExtension } from '../liveSettlement/candidateCareer';
import type { CandidateSave } from '../liveSettlement/candidateSave';
import { TRACKS } from './economy';
import {
  act, afterAdvance, configOf, incProgression, incompatibleInc, ladderConfig, reconcile, validInc, type IncHost, type IncLadder, type IncOp, type IncQuarantine, type IncState,
} from './state';

export type IncSave = CandidateSave & { inc?: IncState; incQuarantine?: IncQuarantine[] };

export function isIncOp(o: unknown): o is IncOp {
  const x = o as IncOp;
  if (!x || typeof x !== 'object') return false;
  if (x.op === 'buy') return (TRACKS as readonly string[]).includes(x.track) && (x.count === 'max' || (Number.isSafeInteger(x.count) && x.count >= 1));
  return x.op === 'move' || x.op === 'content' || x.op === 'cancel-content' || x.op === 'collect';
}

/** The V0.2 layer installed on CandidateCareer only when the inc2 flag is on. */
export function incExtension(ladder: IncLadder): CandidateExtension {
  return {
    incompatible: save => incompatibleInc((save as IncSave).inc),
    progression: save => {
      const inc = (save as IncSave).inc;
      return incProgression(inc && validInc(inc) ? configOf(inc) : ladderConfig(ladder), inc);
    },
    advanced: (before, after) => afterAdvance(before as IncHost & CandidateSave, after as IncHost & CandidateSave, EARTH_EFFORT),
    reconcile: save => reconcile(save as IncHost & CandidateSave, ladder),
    act: (save, op) => (isIncOp(op) ? act(save as IncHost & CandidateSave, op) : null),
  };
}
