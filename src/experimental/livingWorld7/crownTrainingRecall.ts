import type { RpgState } from '../../lib/legacies/progression';
import { DEVELOPMENT_CAP } from '../v10c/development';
import type { DeltaState } from '../w19/deltaEngine';
import { developmentPreparationTarget, preparationChoice, sameOrdinaryLivePreparation, type PreparationTarget } from '../waveX2/rematchPreparation';
import type { CrownMastery, CrownMasteryRound } from './crownMastery';

/** Reuse an earned opening with existing athlete drills. This projects only
 * editable navigation; it cannot start training, admit a set or grant credit. */
export function crownTrainingRecall(state: DeltaState, book: CrownMastery, round: CrownMasteryRound,
  rpg: Pick<RpgState, 'earnedSets'>, options: {
    sideEnabled: boolean; earthAvailable: boolean; remembered?: PreparationTarget;
  }) {
  if (book.career !== String(state.athlete.createdAtMs) || !book.rounds.includes(round) ||
      round.seq <= book.startedAfter || round.seq > state.matchSeq || rpg.earnedSets[round.seq - 1] !== round.matchId ||
      !state.world?.rivals[round.rival]?.won || state.draft || state.tour?.active || state.trialPartner ||
      !state.development || state.training || state.development.home || state.development.coach) return;
  const axis = state.athlete.axes.agility < DEVELOPMENT_CAP ? 'agility' : options.earthAvailable ? 'endurance' : undefined;
  if (!axis) return;
  const target = developmentPreparationTarget(state, {rivalName:round.rival,champion:false},
    'live', round.plan, options.sideEnabled ? round.side : undefined, true);
  if (!target || (options.remembered && preparationChoice(state,options.remembered,true,true) &&
      !sameOrdinaryLivePreparation(target,options.remembered))) return;
  return {target:{...target,plan:round.plan},axis} as const;
}
