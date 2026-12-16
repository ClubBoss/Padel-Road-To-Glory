import { CupSeriesSets } from './CupSeriesSets';

export function CupPreviousSeries({ last, t }: {
  last: { completed: Parameters<typeof CupSeriesSets>[0]['completed']; fixture: { rivalName: string } };
  t: (en: string, ru: string) => string;
}) {
  return <details data-testid="cup-previous-series" className="text-sm text-slate-300">
    <summary className="flex min-h-11 cursor-pointer items-center text-teal-200">
      {t('Previous set scores', 'Счёт в предыдущих сетах')} · {last.fixture.rivalName}
    </summary>
    <CupSeriesSets completed={last.completed} live={false} active={false} t={t}/>
  </details>;
}
