import { CupSeriesSets } from './CupSeriesSets';

export function CupPreviousSeries({ last, season, round, next, t }: {
  last: {
    completed: Parameters<typeof CupSeriesSets>[0]['completed'];
    fixture: { rivalName: string };
    winner: 'near' | 'far';
    sets: { near: number; far: number };
  };
  season: number;
  round: 'glass' | 'overhead';
  next?: string;
  t: (en: string, ru: string) => string;
}) {
  const stage = round === 'glass' ? t('Semifinal', 'Полуфинал') : t('Final', 'Финал');
  const outcome = last.winner === 'far' ? t('Loss', 'Поражение')
    : round === 'overhead' ? t('Cup won', 'Кубок выигран') : t('Win', 'Победа');
  return <details data-testid="cup-previous-series" className="rounded-xl border border-slate-700 px-3 text-sm text-slate-300">
    <summary className="min-h-11 cursor-pointer py-3 text-teal-200">
      <span data-testid="receipt" className="inline-grid gap-1 align-middle">
        <span>{t('Edition', 'Розыгрыш')} {season} · {stage}</span>
        <strong className="text-slate-100">{last.fixture.rivalName} · {outcome} · {last.sets.near}:{last.sets.far}</strong>
        <span>{t('Previous set scores', 'Счёт в предыдущих сетах')}</span>
      </span>
    </summary>
    {next && <p>{next}</p>}
    <div className="pb-3"><CupSeriesSets completed={last.completed} live={false} active={false} t={t}/></div>
  </details>;
}
