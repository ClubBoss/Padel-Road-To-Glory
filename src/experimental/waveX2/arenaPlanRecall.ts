import type { MatchPlan } from '../../core/match/rallyTrace';

export type ArenaPlanRecallContext = {
  seed: string;
  winner: string;
  plan?: MatchPlan;
  opponentName: string;
  partnerName: string;
};

export function arenaPlanRecall(last: ArenaPlanRecallContext | undefined, seed: string, rival: string, partner: string) {
  return last?.seed === seed && last.winner === 'opponent_pair' &&
    last.opponentName === rival && last.partnerName === partner ? last.plan : undefined;
}
