import type { LiveMatchRecord } from '../liveSettlement/record';

type Leg = { outcome: Pick<LiveMatchRecord['outcome'], 'winner'> &
  { finalScore: Pick<LiveMatchRecord['outcome']['finalScore'], 'gamesPlayer' | 'gamesOpponent'> } };

/** Only the opened Cup view's verified completed legs carry a score. */
export function CupSeriesSets({ completed, live, active, round, t }: {
  completed: readonly Leg[];
  live: boolean;
  active: boolean;
  round?: 'glass' | 'overhead';
  t: (eng: string, ru: string) => string;
}) {
  const setName = (set: number) => t(`Set ${set}`, `Сет ${set}`);
  const won = completed.filter(leg => leg.outcome.winner === 'near').length;
  const lost = completed.length - won;
  const final = round === 'overhead';
  const stakes = !live || !round || won >= 2 || lost >= 2 ? undefined
    : won === 1 && lost === 1
      ? final ? t('This set decides the final.', 'Этот сет решит исход финала.')
        : t('This set decides the semifinal.', 'Этот сет решит исход полуфинала.')
      : won === 1
        ? final ? t('A set win seals the final.', 'Победа в сете решит финал.')
          : t('A set win seals the semifinal.', 'Победа в сете решит полуфинал.')
        : lost === 1
          ? final ? t('Win this set to stay in the final.', 'Чтобы остаться в финале, выиграйте этот сет.')
            : t('Win this set to stay in the semifinal.', 'Чтобы остаться в полуфинале, выиграйте этот сет.')
          : undefined;
  return <ol aria-label={t('Series sets, your pair first', 'Сеты серии, ваша пара первой')}
    className="mt-3 grid gap-1 border-t border-slate-600 pt-2 text-start text-sm text-slate-200">
    {completed.map(({outcome: {winner, finalScore}}, i) => <li key={i} className="flex flex-wrap justify-between gap-x-3">
      <span>{setName(i + 1)} · {winner === 'near' ? t('Win', 'Победа') : t('Loss', 'Поражение')}</span>
      <strong className="tabular-nums">{finalScore.gamesPlayer}–{finalScore.gamesOpponent}</strong>
    </li>)}
    {live && <li id="cup-next-set" aria-current="step" className="flex flex-wrap justify-between gap-x-3 text-teal-200">
      <span>{setName(completed.length + 1)}</span>
      <span>{active ? t('In progress', 'В процессе') : t('Ready to start', 'Готов к началу')}</span>
      {stakes && <p className="w-full text-slate-200" data-testid="cup-set-stakes">{stakes}</p>}
    </li>}
  </ol>;
}
