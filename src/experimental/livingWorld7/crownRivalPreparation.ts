import type { MatchPlan } from '../../core/match/rallyTrace';
import type { CourtSide } from '../../core/types';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { postCrownOrdinaryLivePair, type DeltaState } from '../w19/deltaEngine';
import { developmentPreparationTarget, preparationChoice, type PreparationTarget } from '../waveX2/rematchPreparation';
import { matchIntent, type MatchChoice } from '../waveX2/waveX2Model';
import { recordedSets } from './worldModel';

/** A recorded rivalry leads to ordinary preparation only; the record is not admission. */
export function crownRivalPreparation(state:DeltaState, rival:string, {
  plan,side,sideEnabled,selected,remembered,
}: {plan:MatchPlan; side?:CourtSide; sideEnabled:boolean; selected?:MatchChoice; remembered?:PreparationTarget}) {
  if (state.draft || state.titles!==FRONTIERS.length || !postCrownOrdinaryLivePair(state,rival)) return;
  const row=recordedSets(state,rival);
  if (!row || !state.world || row.played>state.matchSeq-state.world.importedSets) return;
  if (selected && (selected.kind!=='ordinary' || selected.name!==rival)) return;
  const savedChoice=preparationChoice(state,remembered,true,true);
  if (savedChoice && (remembered?.development!=='live' || remembered.rival!==rival)) return;
  const intent=matchIntent(state,{kind:'ordinary',name:rival},true);
  if (!intent?.postCrownOrdinaryLive || intent.champion || intent.arenaEvent || intent.elite ||
      intent.rivalName!==rival || intent.ordinaryName!==rival) return;
  return developmentPreparationTarget(state,intent,'live',
    (savedChoice && remembered?.plan) || plan,sideEnabled ? (savedChoice ? remembered?.side : side) : undefined,true);
}
