import type { PrimaryAxisId } from '../../core/types';
import { BUILD_CHOICES, BUILD_SITUATIONS, buildOtherChoice, buildPracticeHref, type BuildChoice } from './buildChoice';
import type { T } from './waveX2Model';

const NAME: Record<BuildChoice, [string, string]> = { power: ['Power focus', 'Цель: сила'], agility: ['Agility focus', 'Цель: ловкость'] };
const HELPS: Record<BuildChoice, [string, string]> = {
  power: ['High-ball sample: higher shot speed is not a better outcome.', 'Пример с высоким мячом: скорость удара не гарантирует лучший исход.'],
  agility: ['Glass sample: higher running speed before contact; both setups reach this ball.', 'Пример со стеклом: скорость бега выше, но обе сборки успевают к этому мячу.'],
};
const WORSE: Record<BuildChoice, [string, string]> = {
  power: ['Glass sample: compare running speed, not who wins.', 'Пример со стеклом: сравните скорость бега, а не счёт.'],
  agility: ['High-ball sample: a faster smash may still miss.', 'Пример с высоким мячом: более быстрый смэш тоже может уйти в аут.'],
};
const FEED: Record<'overhead' | 'glass' | 'volley', [string, string]> = {
  overhead: ['high ball', 'высокий мяч'], glass: ['glass rebound', 'отскок от стекла'], volley: ['volley', 'удар с лёта'],
};

/**
 * Pick which of two attainable builds to develop and try each on the same feed. Practice links open the
 * existing detached, unrewarded matched fixture; nothing here writes to the career.
 */
export function BuildChoiceCard({ choice, onChoose, onTrain, onGear, ru, t }: {
  choice?: BuildChoice;
  onChoose: (choice: BuildChoice | undefined) => void;
  onTrain?: (axis: PrimaryAxisId) => void;
  onGear?: () => void;
  ru: boolean;
  t: T;
}) {
  const locale = ru ? 'ru' : 'en', pick = (pair: [string, string]) => pair[ru ? 1 : 0];
  return <section className="x2-card" data-testid="wx-build-choice" data-choice={choice ?? 'none'} lang={locale}>
    <p className="x2-eyebrow">{t('Choose a training focus', 'Выберите цель тренировки')}</p>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 6 }}>
      {BUILD_CHOICES.map(id => <button key={id} type="button" className={`x2-btn ${choice === id ? '' : 'is-quiet'}`} style={{ minHeight: 44 }}
        aria-pressed={choice === id} data-testid={`wx-build-${id}`} onClick={() => onChoose(choice === id ? undefined : id)}>{pick(NAME[id])}</button>)}
    </div>
    {!choice && <p className="x2-small">{t('Compare two fixed practice setups with the same six-point budget. Your career athlete does not change.',
      'Одни и те же шесть очков, два разных атлета. Выберите цель тренировки и посмотрите, где он помогает, а где нет.')}</p>}
    {choice && <div className="x2-small" style={{ display: 'grid', gap: 6 }}>
      <p data-testid="wx-build-helps">{t('Practice sample: ', 'Тренировочный пример: ')}{pick(HELPS[choice])}{' '}
        <a href={buildPracticeHref(choice, 'helps', locale)} target="_blank" rel="noopener noreferrer" data-testid="wx-build-try-helps">
          {t('Try it: ', 'Попробовать: ')}{pick(FEED[BUILD_SITUATIONS[choice].helps])}</a></p>
      <p data-testid="wx-build-worse">{t('Compare another situation: ', 'Сравните другую ситуацию: ')}{pick(WORSE[choice])}{' '}
        <a href={buildPracticeHref(choice, 'notBetter', locale)} target="_blank" rel="noopener noreferrer" data-testid="wx-build-try-worse">
          {t('See it: ', 'Посмотреть: ')}{pick(FEED[BUILD_SITUATIONS[choice].notBetter])}</a>
        {' · '}<a href={buildPracticeHref(buildOtherChoice(choice), BUILD_SITUATIONS[buildOtherChoice(choice)].helps === BUILD_SITUATIONS[choice].notBetter ? 'helps' : 'notBetter', locale)}
          target="_blank" rel="noopener noreferrer" data-testid="wx-build-try-other">{t('Same feed with the other build', 'Тот же мяч у другого билда')}</a></p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {onTrain && <button type="button" className="x2-btn is-small" style={{ minHeight: 44 }} data-testid="wx-build-drill" onClick={() => onTrain(choice)}>
          {t('Start a free drill', 'Бесплатная тренировка для билда')}</button>}
        {onGear && <button type="button" className="x2-btn is-small is-quiet" style={{ minHeight: 44 }} data-testid="wx-build-gear" onClick={onGear}>
          {t('Review owned gear for this focus', 'Комплект под этот билд')}</button>}
      </div>
      <p>{t('Practice opens a separate tab with a matched practice athlete: no rewards, not your save.',
        'Тренировка открывается в отдельной вкладке с тренировочным атлетом: без наград и без вашего сохранения.')}</p>
    </div>}
  </section>;
}
