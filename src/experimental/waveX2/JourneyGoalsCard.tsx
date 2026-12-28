import type { DeltaState } from '../w19/deltaEngine';
import type { PrimaryAxisId } from '../../core/types';
import type { EffortCurve } from '../v10c/development';
import { developmentJourney } from './developmentJourney';
import type { T } from './waveX2Model';

/** Optional goals from persisted progress. A drill only starts after an explicit action through the existing handler. */
export function DevelopmentJourney({ state, t, ru, curve, onTrain, noir = false }: { state: DeltaState; t: T; ru: boolean; curve?: EffortCurve; noir?: boolean; onTrain?: (axis: PrimaryAxisId) => void }) {
  const { phase, objectives } = developmentJourney(state, curve);
  if (!objectives.length) return null;
  const title = phase === 'early' ? t('Getting established', 'Первые шаги')
    : phase === 'intermediate' ? t('Choose your direction', 'Выберите направление') : t('Mastering the career', 'Мастерство карьеры');
  if (noir && !ru) {
    const axisName = (axis: PrimaryAxisId) => axis.charAt(0).toUpperCase() + axis.slice(1);
    const entry = (o: typeof objectives[number], lead=false) => <div key={o.id} className={lead?'r8-goal is-lead':'r8-goal'} data-testid={`wx-journey-${o.id}`}>
      {o.axis ? <img src={`/assets/career-art/gym/${o.axis}-0.webp`} alt="" width={58} height={58}/> : <img src={o.kind==='kit' ? '/assets/career-art/awards/collection.webp' : '/assets/career-art/awards/arena.webp'} alt="" width={52} height={52}/>}
      <div><small>{o.kind==='attribute' ? 'Base rank' : o.kind==='kit' ? 'Equipment' : 'Career'}</small><strong>{o.en}</strong>
      <div className="r8-progress"><progress aria-label={o.en} value={o.have} max={o.need}/><span>{o.have}/{o.need}</span></div></div>
      {o.axis && o.drills && onTrain ? <button type="button" className={lead ? 'x2-btn cn-goal-cta is-primary' : 'x2-btn cn-goal-cta'} data-testid={`wx-journey-train-${o.id}`} onClick={()=>onTrain(o.axis!)}>Start free drill · {axisName(o.axis)}</button>:null}
      {o.drills ? <small className="r8-goal-pace" data-testid={`wx-journey-drills-${o.id}`}>About {o.drills} free {o.drills===1?'drill':'drills'} to the next rank.</small>:null}
    </div>;
    return <section data-testid="wx-development-journey" data-phase={phase} data-noir-journey="true" className="r8-journey">
      <div className="r8-next-card" data-testid="r8-next-objective"><p className="r8-kicker">Suggested goal</p>{entry(objectives[0]!,true)}</div>
      {objectives.length>1 && <details className="r8-fold"><summary data-testid="r8-other-objectives">Other goals <span>{objectives.length-1}</span></summary><div className="r8-other-list">{objectives.slice(1).map(o=>entry(o))}</div></details>}
    </section>;
  }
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
