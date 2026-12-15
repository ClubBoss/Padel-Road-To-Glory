import { Mountain, Play, X } from 'lucide-react';
import { permanentRank, type RpgState } from '../../lib/legacies/progression';
import type { CandidateAction } from '../liveSettlement/candidateCareer';
import type { DeltaState } from '../w19/deltaEngine';
import type { T } from './waveX2Model';

export function EarthTraining({credit = 15, rpg, state, remaining, disabled, act, t}: {
  credit?: number; rpg: RpgState; state: DeltaState; remaining?: number; disabled: boolean;
  act: (action: CandidateAction) => void; t: T;
}) {
  const effort = rpg.effort.endurance;
  const goal = effort < 30 ? 30 : effort < 90 ? 90 : undefined;
  const rank = permanentRank(rpg, 'endurance');
  const otherActive = Boolean(state.development?.home || state.development?.coach || state.training);
  return <div className="x2-axis-card max-earth-training" data-testid="wx-earth-training">
    <div className="max-earth-stage">
      <Mountain size={36} aria-hidden="true"/>
      <div><span className="x2-eyebrow">{t('Permanent · Earth','Постоянно · Земля')}</span>
        <h3 tabIndex={-1} data-testid="earth-training-heading">{t('Endurance','Выносливость')} {rank}{goal !== undefined && <> → {rank + 1}</>}</h3>
        <span data-testid="earth-effort">{goal ? t('Effort','Усилия') + ' ' + effort + '/' + goal : t('Drill complete','Тренировка освоена')}</span>
        {goal && <progress aria-label={t('Endurance effort','Усилия на выносливость')} value={effort} max={goal}/>}
      </div>
    </div>
    {remaining !== undefined
      ? <strong role="status">{state.draft ? t('Paused during match','Пауза на время матча') : t('Training','Тренировка')} · {Math.ceil(remaining/1000)}{t('s',' с')}</strong>
      : <small>{otherActive ? t('Finish the active session first.','Сначала завершите текущее занятие.') : t('Can steady difficult returns after sustained movement.','Может снизить разброс сложных возвратов после долгого движения.')}</small>}
    {remaining !== undefined && <small data-testid="earth-unfinished-note">{state.draft
      ? t('Waiting for the match to end.', 'Продолжится после окончания матча.')
      : t('Can finish while you’re away.', 'Может завершиться без вас.')} {t('Cancelling keeps earned effort only.', 'Отмена сохраняет только накопленные усилия.')}</small>}
    {((goal !== undefined) || remaining !== undefined) && <button type="button" className="x2-cta" data-testid="convergence-earth"
      disabled={disabled || Boolean(state.draft) || (remaining === undefined && otherActive)}
      onClick={() => act({type: remaining === undefined ? 'train-earth' : 'cancel-earth'})}>
      {remaining === undefined ? <Play size={16} aria-hidden="true"/> : <X size={16} aria-hidden="true"/>}
      {remaining === undefined ? t(`Train 60s · Free +${credit} effort`,`60 с · Бесплатно +${credit} усилий`) : t('Cancel drill','Отменить тренировку')}
    </button>}
  </div>;
}
