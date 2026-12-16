import type { LiveMatchRecord } from '../liveSettlement/record';

type Leg = { outcome: Pick<LiveMatchRecord['outcome'], 'winner'> &
  { finalScore: Pick<LiveMatchRecord['outcome']['finalScore'], 'gamesPlayer' | 'gamesOpponent'> } };

/** Only the opened Cup view's verified completed legs carry a score. */
export function CupSeriesSets({ completed, live, active, t }: {
  completed: readonly Leg[];
  live: boolean;
  active: boolean;
  t: (eng: string, ru: string) => string;
}) {
  const setName = (set: number) => t(`Set ${set}`, `Сет ${set}`);
  return <ol aria-label={t('Series sets, your pair first', 'Сеты серии, ваша пара первой')}
    className="mt-3 grid gap-1 border-t border-slate-600 pt-2 text-start text-sm text-slate-200">
    {completed.map(({outcome: {winner, finalScore}}, i) => <li key={i} className="flex flex-wrap justify-between gap-x-3">
      <span>{setName(i + 1)} · {winner === 'near' ? t('Win', 'Победа') : t('Loss', 'Поражение')}</span>
      <strong className="tabular-nums">{finalScore.gamesPlayer}–{finalScore.gamesOpponent}</strong>
    </li>)}
    {live && <li id="cup-next-set" aria-current="step" className="flex flex-wrap justify-between gap-x-3 text-teal-200">
      <span>{setName(completed.length + 1)}</span>
      <span>{active ? t('In progress', 'В процессе') : t('Ready to start', 'Готов к началу')}</span>
    </li>}
  </ol>;
}
