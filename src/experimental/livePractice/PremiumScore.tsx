/** Presentation only. The containing live status owns the accessible score. */
export function PremiumScore({ own, games, points, paired = false }: {
  own: string;
  games: readonly [number, number];
  points?: { values: readonly [string, string]; label: string; tieBreak?: boolean };
  paired?: boolean;
}) {
  if (paired) return <span className="premium-score paired-score" aria-hidden="true"
    data-point-kind={points ? points.tieBreak ? 'tie-break' : 'regular' : undefined}>
    <small className="paired-score-own">{own}</small>
    <strong className="paired-score-value paired-score-left">{games[0]}</strong>
    <span className="paired-score-dash">–</span>
    <strong className="paired-score-value paired-score-right">{games[1]}</strong>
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
