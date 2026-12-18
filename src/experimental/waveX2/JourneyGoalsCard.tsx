import type { DeltaState } from '../w19/deltaEngine';
import type { PrimaryAxisId } from '../../core/types';
import type { EffortCurve } from '../v10c/development';
import { developmentJourney } from './developmentJourney';
import type { T } from './waveX2Model';

/** Optional goals from persisted progress. A drill only starts after an explicit action through the existing handler. */
export function DevelopmentJourney({ state, t, ru, curve, onTrain }: { state: DeltaState; t: T; ru: boolean; curve?: EffortCurve; onTrain?: (axis: PrimaryAxisId) => void }) {
  const { phase, objectives } = developmentJourney(state, curve);
  if (!objectives.length) return null;
  const title = phase === 'early' ? t('Getting established', 'Первые шаги')
    : phase === 'intermediate' ? t('Choose your direction', 'Выберите направление') : t('Mastering the career', 'Мастерство карьеры');
  return <section className="x2-card" data-testid="wx-development-journey" data-phase={phase} lang={ru ? 'ru' : 'en'}>
    <p className="x2-eyebrow">{title}</p>
    <ul className="x2-small" style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 6 }}>
      {objectives.map(o => <li key={o.id} data-testid={`wx-journey-${o.id}`}>
        {ru ? o.ru : o.en} <span className="x2-num">({o.have}/{o.need})</span>
        {o.drills ? <small style={{ display: 'block' }} data-testid={`wx-journey-drills-${o.id}`}>{t(`Next rank: about ${o.drills} free Home drill${o.drills === 1 ? '' : 's'}.`, `Следующий ранг: примерно ${o.drills} бесплатных домашних тренировок.`)}</small> : null}
        {o.axis && o.drills && onTrain ? <button type="button" className="x2-btn is-small" style={{ minHeight: 44 }} data-testid={`wx-journey-train-${o.id}`}
          onClick={() => onTrain(o.axis!)}>{t('Start a free drill', 'Начать бесплатную тренировку')}</button> : null}
      </li>)}
    </ul>
    <p className="x2-small">{t('Optional goals from your saved progress. Nothing here costs or unlocks anything.',
      'Необязательные цели по сохранённому прогрессу. Здесь ничего не стоит и ничего не открывает.')}</p>
  </section>;
}
