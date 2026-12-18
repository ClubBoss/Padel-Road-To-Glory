import type { PrimaryAxisId } from '../../core/types';
import { BUILD_CHOICES, BUILD_SITUATIONS, buildOtherChoice, buildPracticeHref, type BuildChoice } from './buildChoice';
import type { T } from './waveX2Model';

const NAME: Record<BuildChoice, [string, string]> = { power: ['Power build', 'Силовой билд'], agility: ['Agility build', 'Билд ловкости'] };
const HELPS: Record<BuildChoice, [string, string]> = {
  power: ['High ball: your overhead leaves the racket harder.', 'Высокий мяч: смэш летит сильнее.'],
  agility: ['Back-glass rebound: you get to the ball sooner.', 'Отскок от заднего стекла: вы успеваете раньше.'],
};
const WORSE: Record<BuildChoice, [string, string]> = {
  power: ['Chasing a back-glass rebound: Agility is the better choice.', 'Погоня за отскоком от стекла: лучше ловкость.'],
  agility: ['High ball: Power is the better choice.', 'Высокий мяч: лучше сила.'],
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
    <p className="x2-eyebrow">{t('Choose your build', 'Выберите билд')}</p>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 6 }}>
      {BUILD_CHOICES.map(id => <button key={id} type="button" className={`x2-btn ${choice === id ? '' : 'is-quiet'}`} style={{ minHeight: 44 }}
        aria-pressed={choice === id} data-testid={`wx-build-${id}`} onClick={() => onChoose(choice === id ? undefined : id)}>{pick(NAME[id])}</button>)}
    </div>
    {!choice && <p className="x2-small">{t('Same six points, two different athletes. Pick one to see where it helps and where it does not.',
      'Одни и те же шесть очков, два разных атлета. Выберите билд и посмотрите, где он помогает, а где нет.')}</p>}
    {choice && <div className="x2-small" style={{ display: 'grid', gap: 6 }}>
      <p data-testid="wx-build-helps">{t('Helps: ', 'Помогает: ')}{pick(HELPS[choice])}{' '}
        <a href={buildPracticeHref(choice, 'helps', locale)} target="_blank" rel="noopener noreferrer" data-testid="wx-build-try-helps">
          {t('Try it: ', 'Попробовать: ')}{pick(FEED[BUILD_SITUATIONS[choice].helps])}</a></p>
      <p data-testid="wx-build-worse">{t('Not better here: ', 'Не лучший выбор: ')}{pick(WORSE[choice])}{' '}
        <a href={buildPracticeHref(choice, 'notBetter', locale)} target="_blank" rel="noopener noreferrer" data-testid="wx-build-try-worse">
          {t('See it: ', 'Посмотреть: ')}{pick(FEED[BUILD_SITUATIONS[choice].notBetter])}</a>
        {' · '}<a href={buildPracticeHref(buildOtherChoice(choice), BUILD_SITUATIONS[buildOtherChoice(choice)].helps === BUILD_SITUATIONS[choice].notBetter ? 'helps' : 'notBetter', locale)}
          target="_blank" rel="noopener noreferrer" data-testid="wx-build-try-other">{t('Same feed with the other build', 'Тот же мяч у другого билда')}</a></p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {onTrain && <button type="button" className="x2-btn is-small" style={{ minHeight: 44 }} data-testid="wx-build-drill" onClick={() => onTrain(choice)}>
          {t('Start a free drill for this build', 'Бесплатная тренировка для билда')}</button>}
        {onGear && <button type="button" className="x2-btn is-small is-quiet" style={{ minHeight: 44 }} data-testid="wx-build-gear" onClick={onGear}>
          {t('Review kit for this build', 'Комплект под этот билд')}</button>}
      </div>
      <p>{t('Practice opens a separate tab with a matched practice athlete: no rewards, not your save.',
        'Тренировка открывается в отдельной вкладке с тренировочным атлетом: без наград и без вашего сохранения.')}</p>
    </div>}
  </section>;
}
