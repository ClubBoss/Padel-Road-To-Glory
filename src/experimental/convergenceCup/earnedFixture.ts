import { createArchiveCareer } from '../v10g/sportFirst';
import { startHomeProgram } from '../v10c/development';
import { advanceDelta, canPlayChampion, improveDeltaAxis, lockDeltaTactic, prepareDeltaMatch, settleDeltaMatch, type DeltaState } from '../w19/deltaEngine';
import { archiveModel, equipArchiveModel } from '../bplus/archive';
import { FRONTIERS } from '../w181/idleBattlerEngine';

const axes = ['power', 'agility', 'control'] as const;
export const GLASS_SAMPLE_SEEDS = { primary: 1796700000800, secondary: 1796700008719 } as const;
const total = (id: Parameters<typeof archiveModel>[0]) => Object.values(archiveModel(id).bonus).reduce((a, b) => a + b, 0);

/** Deterministic disposable preparation sample. Every title and qualification
 * win is resolved by the unchanged Quick career engine. No arena event played.
 * No fake score, currency or set increment. */
export function buildGlassSample(seed: number = GLASS_SAMPLE_SEEDS.primary): { state: DeltaState; titleSets: number[] } {
  let state = createArchiveCareer(seed, 'sport-stable');
  const titleSets: number[] = [];
  for (let attempt = 0; attempt < 120; attempt++) {
    if (state.cleared === FRONTIERS.length && canPlayChampion(state)) return { state, titleSets };
    const axis = [...axes].sort((a, b) => state.athlete.axes[a] - state.athlete.axes[b])[0]!;
    const before = state;
    state = improveDeltaAxis(advanceDelta(startHomeProgram(state, axis, true), state.clockMs + 300000), axis);
    state = settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(state, state.cleared < FRONTIERS.length && canPlayChampion(state), 'balanced'), 'balanced'), 'balanced');
    if (state.matchSeq !== before.matchSeq + 1) throw new Error('Sample qualifier did not advance');
    if (state.cleared > before.cleared) titleSets.push(state.matchSeq);
    for (const id of state.archive!.owned) {
      const current = state.archive!.equipped[archiveModel(id).slot];
      if (!current || total(id) > total(current)) state = equipArchiveModel(state, id, state.archive!.revision);
    }
  }
  throw new Error('Sample did not earn Glass eligibility within bounds');
}
