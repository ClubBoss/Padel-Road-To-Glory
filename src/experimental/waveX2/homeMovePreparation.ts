import type { MatchPlan } from '../../core/match/rallyTrace';
import { INC_VERSION_V2, moveQuote, type IncState } from '../incrementalV02/state';
import type { DeltaState } from '../w19/deltaEngine';
import { developmentPreparationTarget, type PreparationTarget } from './rematchPreparation';
import type { NextMatch } from './waveX2Model';

export type HomeMoveRequest = Readonly<{ target: PreparationTarget; nextTier: number; price: number }>;

/** A chosen ordinary set only. Never attach an investment to the rotating default. */
export function homeMoveTarget(state: DeltaState, intent: NextMatch | null | undefined, chosen: boolean,
  plan: MatchPlan, side?: 'left' | 'right'): PreparationTarget | undefined {
  if (!chosen || !intent?.live || !intent.ordinaryName || intent.rivalName !== intent.ordinaryName ||
      intent.champion || intent.arenaEvent || intent.elite) return;
  return developmentPreparationTarget(state, intent, 'live', plan, side);
}

export function homeMoveOutcome(inc: IncState, current: PreparationTarget | undefined, request?: HomeMoveRequest): 'hold' | 'moved' | undefined {
  if (inc.version !== INC_VERSION_V2 || !current) return;
  const previous = request?.target;
  if (previous && inc.last?.kind === 'move' && inc.tier === request.nextTier && inc.last.tier === inc.tier &&
      inc.last.cost === request.price && previous.career === current.career && previous.seq === current.seq &&
      previous.frontier === current.frontier && previous.rival === current.rival &&
      previous.champion === current.champion && previous.development === current.development &&
      previous.plan === current.plan && previous.side === current.side) return 'moved';
  if (moveQuote(inc) !== null) return 'hold';
}
