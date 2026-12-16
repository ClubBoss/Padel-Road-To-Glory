/** Presentation only. The containing live status owns the accessible score. */
export function PremiumScore({ own, games, points }: {
  own: string;
  games: readonly [number, number];
  points?: { values: readonly [string, string]; label: string };
}) {
  return <span className="premium-score" aria-hidden="true">
    <span className="premium-score-games"><small>{own}</small><strong>{games.join('–')}</strong></span>
    {points && <span className="premium-score-points"><span>{points.label}</span> {points.values.join('–')}</span>}
  </span>;
}
