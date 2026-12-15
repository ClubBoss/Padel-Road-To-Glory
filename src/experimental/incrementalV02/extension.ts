import { EARTH_EFFORT, type CandidateExtension } from '../liveSettlement/candidateCareer';
import type { CandidateSave } from '../liveSettlement/candidateSave';
import { TRACKS } from './economy';
import { enableExpandedLedgerOnFreshDelta } from './ledgerMigration';
import {
  act, afterAdvance, configOf, INC_VERSION, INC_VERSION_V2, incProgression, incompatibleIncHost, ladderConfig, reconcile,
  validInc, type IncHost, type IncLadder, type IncOp, type IncQuarantine, type IncState, type IncVersion,
} from './state';

export type IncSave = CandidateSave & { inc?: IncState; incQuarantine?: IncQuarantine[] };

export function isIncOp(o: unknown): o is IncOp {
  const x = o as IncOp;
  if (!x || typeof x !== 'object') return false;
  if (x.op === 'buy') return (TRACKS as readonly string[]).includes(x.track) && (x.count === 'max' || (Number.isSafeInteger(x.count) && x.count >= 1));
  return x.op === 'move' || x.op === 'content' || x.op === 'cancel-content' || x.op === 'collect';
}

/**
 * The V0.2 layer installed on CandidateCareer only when the inc2 flag is on.
 * - `version = 1` (default): exact 00b7374 behavior ($9.99M legacy cap, v1 linear fan curve).
 * - `version = 2` (opt-in `inc2eco=v2` in isolated v2 DB): expanded $90T v2 ledger + F1_fame_reach.
 */
export function incExtension(ladder: IncLadder, version: IncVersion = INC_VERSION): CandidateExtension {
  return {
    prepareInitial: version === INC_VERSION_V2
      ? save => reconcile({ ...save, delta: enableExpandedLedgerOnFreshDelta(save.delta) } as IncHost & CandidateSave, ladder, INC_VERSION_V2)
      : undefined,
    incompatible: save => incompatibleIncHost(save as IncSave, version),
    progression: save => {
      const inc = (save as IncSave).inc;
      return incProgression(inc && validInc(inc, save.delta, version) ? configOf(inc) : ladderConfig(ladder, version), inc);
    },
    advanced: (before, after) => afterAdvance(before as IncHost & CandidateSave, after as IncHost & CandidateSave, EARTH_EFFORT),
    reconcile: save => reconcile(save as IncHost & CandidateSave, ladder, version),
    act: (save, op) => (isIncOp(op) ? act(save as IncHost & CandidateSave, op, version) : null),
  };
}
