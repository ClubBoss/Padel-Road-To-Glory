import { rivalIdentity } from '../careerWorld/rivalPresentation';

type PairSide = 'near' | 'far';
type ScoreBeat = { side: PairSide; kind: 'serve' | 'point' | 'game' | 'set' };

/** Visual-only phase marker. A first service fault never awards a point. */
export function scoreBeat(phase: string, set?: {
  server: 'alex' | 'mateo' | 'mia' | 'leo';
  fault?: 'fault' | 'double';
  winner?: PairSide;
}, pointWinner?: PairSide, gameWinner?: PairSide): ScoreBeat | undefined {
  if (!set) return;
  if (phase === 'ready' && !set.winner) {
    return { side: set.server === 'alex' || set.server === 'mateo' ? 'near' : 'far', kind: 'serve' };
  }
  if (phase !== 'ended') return;
  if (set.winner) return { side: set.winner, kind: 'set' };
  if (pointWinner && set.fault !== 'fault') return { side: pointWinner, kind: gameWinner === pointWinner ? 'game' : 'point' };
}

/** Presentation only. The containing live status owns the accessible score. */
export function PremiumScore({ own, opponent, games, points, paired = false, beat, until, careerRival = false, serving }: {
  own: string;
  opponent?: string;
  games: readonly [number, number];
  points?: { values: readonly [string, string]; label: string; tieBreak?: boolean; golden?: boolean };
  paired?: boolean;
  beat?: ScoreBeat;
  careerRival?: boolean;
  /** Which pair is currently serving (presentation-only indicator dot). */
  serving?: PairSide;
  /** A match counted in points alone: what it is played to, in place of the point score. */
  until?: string;
}) {
  const rivalAccent = careerRival && opponent ? rivalIdentity(opponent)?.accent : undefined;
  if (paired) return <span className="premium-score paired-score" aria-hidden="true"
    data-score-teams={opponent ? true : undefined} data-score-beat={beat?.kind} data-score-side={beat?.side}
    data-serving={serving}
    data-point-kind={points ? points.tieBreak ? 'tie-break' : points.golden ? 'golden' : 'regular' : undefined}>
    <small className="paired-score-own">{own}</small>
    {opponent && <small className="paired-score-opponents" style={rivalAccent ? { color: rivalAccent } : undefined}>{opponent}</small>}
    <strong className="paired-score-value paired-score-left">{games[0]}</strong>
    <span className="paired-score-dash">–</span>
    <strong className="paired-score-value paired-score-right">{games[1]}</strong>
    {until && <span className="paired-score-point-label paired-score-until">{until}</span>}
    {points && <>
      <span className="paired-score-point paired-score-left">{points.values[0]}</span>
      <span className="paired-score-point-label">{points.label}</span>
      <span className="paired-score-point paired-score-right">{points.values[1]}</span>
    </>}
  </span>;
  return <span className="premium-score" aria-hidden="true">
    <span className="premium-score-games"><small>{own}</small><strong>{games.join('–')}</strong></span>
    {points && <span className="premium-score-points"><span>{points.label}</span> {points.values.join('–')}</span>}
  </span>;
}
