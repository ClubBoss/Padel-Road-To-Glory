import type { Team } from '../livePractice/ball';
import { PHYSICAL_POWER_V1_SCALE, CONVERGENCE_SCALE, type SportingSetup } from '../livePractice/sportingSetup';
import { digestOf } from './digest';
import { LiveMatchRecorder, verifyLiveRecord, type LiveMatchRecord, type RecorderCheckpoint } from './record';
import { restoreCheckpoint } from './isolation';

export const BO3_VERSION = 'bo3-short-v1' as const;
export const BO3_RPG_VERSION = 'bo3-rpg-v2' as const;
type SeriesVersion = typeof BO3_VERSION | typeof BO3_RPG_VERSION;
const scaleOf = (v: SeriesVersion) => v === BO3_RPG_VERSION ? CONVERGENCE_SCALE : PHYSICAL_POWER_V1_SCALE;
type Ordinal = 0 | 1 | 2;

export interface Bo3Checkpoint {
  readonly version: SeriesVersion;
  readonly fixture: SportingSetup;
  readonly completed: readonly LiveMatchRecord[];
  readonly active?: RecorderCheckpoint;
}

export interface Bo3Terminal {
  readonly version: SeriesVersion;
  readonly fixture: SportingSetup;
  readonly completed: readonly LiveMatchRecord[];
  readonly winner: Team;
  readonly sets: { near: number; far: number };
  readonly matchId: string;
}

export function bo3SetSetup(fixture: SportingSetup, ordinal: Ordinal, version: SeriesVersion = BO3_VERSION): SportingSetup {
  if (fixture.bo3Leg || fixture.courtSideV1 !== undefined) throw new Error('BO3 proof is separate from an official Glass or ordinary career result');
  return { ...fixture, seed: fixture.seed + '#bo3:' + ordinal,
    bo3Leg: { version, ordinal, first: ordinal === 1 ? 'far' : 'near' } };
}

function progress(done: readonly LiveMatchRecord[], fixture: SportingSetup, version: SeriesVersion) {
  const sets = { near: 0, far: 0 };
  let winner: Team | undefined;
  if (done.length > 3) return null;
  for (let i = 0; i < done.length; i++) {
    const leg = done[i]!;
    if (winner || digestOf(leg.setup) !== digestOf(bo3SetSetup(fixture, i as Ordinal, version)) ||
        leg.scale !== scaleOf(version)) return null;
    const v = verifyLiveRecord(leg);
    if (!v.ok) return null;
    if (++sets[v.outcome.winner] === 2) winner = v.outcome.winner;
  }
  return { sets, winner };
}

/** Restore only an exact roster/seed/plan/ordinal record chain. An unfinished
 * rally isn't serialized; standard attempt checkpoint behavior is used. */
export function reopenBo3(cp: Bo3Checkpoint): LiveMatchRecorder | Bo3Terminal | null {
  if ((cp.version !== BO3_VERSION && cp.version !== BO3_RPG_VERSION) || cp.fixture.bo3Leg || cp.fixture.courtSideV1 !== undefined) return null;
  const state = progress(cp.completed, cp.fixture, cp.version);
  if (!state) return null;
  if (state.winner) {
    if (cp.active) return null;
    const terminal = { version: cp.version, fixture: cp.fixture, completed: cp.completed, winner: state.winner, sets: state.sets };
    return { ...terminal, matchId: digestOf(terminal) };
  }
  if (cp.completed.length >= 3) return null;
  const setup = bo3SetSetup(cp.fixture, cp.completed.length as Ordinal, cp.version);
  return cp.active ? restoreCheckpoint(cp.active, setup, scaleOf(cp.version)) : new LiveMatchRecorder(setup, scaleOf(cp.version));
}

