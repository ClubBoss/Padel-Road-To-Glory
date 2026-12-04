import type { MatchScoreEvent } from './contracts';
import { oppositePair, tiebreakServer } from './rallyTrace';
export function validShortSet(events: readonly MatchScoreEvent[]): boolean {
  let p = 0, o = 0, gp = 0, go = 0;
  let server: MatchScoreEvent['winningPair'] = 'player_pair';
  const labels = ['0', '15', '30', '40'];
  for (let i = 0; i < events.length; i++) {
    const e = events[i]!;
    const tie = gp === 4 && go === 4;
    if (e.rally && e.rally.strokes?.[0]?.pair !== (tie ? tiebreakServer(server, p + o) : server)) return false;
    if (e.winningPair === 'player_pair') p++; else o++;
    let finished = false;
    if (tie) {
      if (Math.max(p, o) >= 7 && Math.abs(p - o) >= 2) {
        if (p > o) gp++; else go++;
        finished = true;
      }
    } else if (p === 4 || o === 4) {
      if (p === 4) gp++; else go++;
      p = 0; o = 0; server = oppositePair(server);
      finished = Math.max(gp, go) >= 4 && Math.abs(gp - go) >= 2;
    }
    const s = e.scoreAfter;
    if (!s || s.gamesPlayer !== gp || s.gamesOpponent !== go
        || s.pointDisplayPlayer !== (tie ? String(p) : labels[p])
        || s.pointDisplayOpponent !== (tie ? String(o) : labels[o])
        || s.setsWonPlayer !== Number(finished && gp > go)
        || s.setsWonOpponent !== Number(finished && go > gp)
        || s.isTieBreak !== (!finished && gp === 4 && go === 4)) return false;
    if (finished !== (i === events.length - 1)) return false;
  }
  return events.length > 0;
}
