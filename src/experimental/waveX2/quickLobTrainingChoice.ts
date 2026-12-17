import type { DeltaState } from '../w19/deltaEngine';

/** Same-career recorded Quick observations, not point winners or a diagnosis. */
export function quickLobTrainingChoice(state: DeltaState, latestCredit: string | undefined) {
  const last = state.last;
  const match = last?.match;
  if (!last || !match || state.draft || !state.matchSeq || latestCredit !== `quick:${state.matchSeq}` || match.winner !== 'opponent_pair' || last.champion || last.arenaEvent ||
      match.seed !== `${state.athlete.createdAtMs}:delta:${state.matchSeq}` || match.sportingEngine !== 'causal_v4') return;
  const score = match.finalScore;
  if (score.setsWonOpponent < 1 || score.gamesPlayer >= score.gamesOpponent) return;
  let succeeded = 0;
  let attempts = 0;
  for (const event of match.events) {
    const exchange = event.causalExchange;
    if (exchange?.version !== 'causal_v4' || exchange.calibration?.input.natural !== false) continue;
    const seen = new Set<number>();
    for (const step of exchange.net?.steps ?? []) {
      if (step.actor !== 'player_pair' || step.action !== 'lob' || typeof step.roll.success !== 'boolean' ||
          step.strokeIndex === null || !Number.isSafeInteger(step.strokeIndex) || seen.has(step.strokeIndex)) continue;
      const stroke = event.rally?.strokes[step.strokeIndex];
      if (stroke?.pair !== 'player_pair' || stroke.shot !== 'lob') continue;
      seen.add(step.strokeIndex);
      attempts++;
      if (step.roll.success) succeeded++;
    }
  }
  if (attempts >= 3 && succeeded < attempts) return { rival: match.opponentName, succeeded, attempts };
}
