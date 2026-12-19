import type { LiveMatchRecord } from '../liveSettlement/record';
import type { DeltaState } from '../w19/deltaEngine';
import { preparationChoice, type PreparationTarget } from './rematchPreparation';
import { AXES, DEVELOPMENT_CAP } from '../v10c/development';
import { matchIntent, type NextMatch } from './waveX2Model';

type Result = Readonly<{ source: 'live' | 'canonical'; rival: string; won: boolean; champion?: boolean;
  arenaEvent?: unknown; scoreLabel: string }>;

export function resultWinDevelopmentTarget(state: DeltaState, result: Result, next: NextMatch | null | undefined,
  proof: { record?: Pick<LiveMatchRecord, 'matchId' | 'setup' | 'outcome'>; latestCredit?: string }) {
  const { record, latestCredit } = proof;
  const score = record?.outcome.finalScore;
  if (!state.matchSeq || state.draft || state.tour?.active || result.source !== 'live' || !result.won || result.champion ||
      result.arenaEvent || !record?.matchId || latestCredit !== record.matchId || record.setup.champion ||
      record.setup.bo3Leg || record.setup.seq !== state.matchSeq || record.setup.frontierIndex !== state.cleared ||
      record.setup.rivalName !== result.rival || record.outcome.winner !== 'near' || score?.setsWonPlayer !== 1 ||
      score.setsWonOpponent !== 0 || score.gamesPlayer <= score.gamesOpponent ||
      result.scoreLabel !== `${score.gamesPlayer}–${score.gamesOpponent}` ||
      !next?.live || next.champion || next.arenaEvent || next.elite || !next.ordinaryName ||
      next.ordinaryName !== next.rivalName || next.rivalName === result.rival) return undefined;
  const intent = matchIntent(state, { kind: 'ordinary', name: next.ordinaryName });
  if (!intent?.live || intent.rivalName !== next.rivalName || intent.rivalStyle !== next.rivalStyle) return undefined;
  // No plan/side copied from the settled set. A new opponent's preparation
  // stays editable; this hint pins only the matchup and existing mode.
  const target: PreparationTarget = { career: state.athlete.createdAtMs, seq: state.matchSeq, frontier: state.cleared,
    rival: intent.rivalName, champion: false, development: "live" };
  if (preparationChoice(state, target, true)) return target;
}

/** Use the verified Result return only when Gear is reviewing that same ordinary Live matchup. */
export function resultGearPreparationTarget(state: DeltaState, verifiedWin: PreparationTarget | undefined,
  viewed: NextMatch | null | undefined): PreparationTarget | undefined {
  if (!verifiedWin || verifiedWin.champion || verifiedWin.development !== 'live' || state.trialPartner || state.tour?.active ||
      !viewed?.live || viewed.champion || viewed.arenaEvent || viewed.elite ||
      viewed.ordinaryName !== viewed.rivalName || viewed.rivalName !== verifiedWin.rival ||
      !preparationChoice(state, verifiedWin, true)) return;
  return verifiedWin;
}

/** A first ordinary winner may deliberately reserve the purse and train; never consume a session here. */
export function firstWinFreeTrainingTarget(state: DeltaState, target: PreparationTarget | undefined): PreparationTarget | undefined {
  if (state.wins !== 1 || state.cleared !== 0 || state.localWins !== 1 || state.training || !state.development ||
      state.development.home || state.development.coach || !AXES.some(axis=>state.athlete.axes[axis]<DEVELOPMENT_CAP) ||
      !target || target.champion || target.development!=='live' || !preparationChoice(state,target,true)) return;
  return target;
}
