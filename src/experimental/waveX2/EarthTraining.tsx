import { useContext } from 'react';
import { NoirDevelopment } from '../athleteMastery9/noirDevelopmentContext';
import { Mountain, Play, X } from 'lucide-react';
import { staminaCareerBenefit } from './staminaCareerCopy';
import { permanentRank, type RpgState } from '../../lib/legacies/progression';
import { EARTH_EFFORT, type CandidateAction } from '../liveSettlement/candidateCareer';
import type { DeltaState } from '../w19/deltaEngine';
import type { T } from './waveX2Model';
import { EARTH_SESSION_SECONDS, earthTrainingGoal } from './earthTrainingProgress';
import { AthleteTrainerBudget, type AthleteTrainerBudgetControls } from '../incrementalV02/AthleteTrainerBudget';
import { INC_VERSION_V2 } from '../incrementalV02/state';

export function EarthTraining({credit = EARTH_EFFORT, rpg, state, remaining, disabled, act, t, ru = false, trainerBudget, staminaCareer = false}: {
  staminaCareer?: boolean;
  credit?: number; rpg: RpgState; state: DeltaState; remaining?: number; disabled: boolean;
  act: (action: CandidateAction) => void; t: T;
  ru?: boolean; trainerBudget?: AthleteTrainerBudgetControls;
}) {
  const budget = trainerBudget?.inc.version === INC_VERSION_V2 ? trainerBudget : undefined;
  const effort = rpg.effort.endurance;
  const goal = earthTrainingGoal(effort);
  const rank = permanentRank(rpg, 'endurance');
  const noir = useContext(NoirDevelopment) && !ru;
  const afterSession = permanentRank({...rpg,effort:{...rpg.effort,endurance:effort+credit}},'endurance');
  const otherActive = Boolean(state.development?.home || state.development?.coach || state.training);
  return <div className="x2-axis-card max-earth-training" data-testid="wx-earth-training" data-noir-earth={noir || undefined}>
    <div className="max-earth-stage">
      {noir ? <span className="tc-exercise-art" data-axis="endurance" aria-hidden="true"><img src="/assets/career-art/home/rope.webp" alt="" width={320} height={320} decoding="async" draggable={false} /></span> : <Mountain size={36} aria-hidden="true"/>}
      <div><span className="x2-eyebrow">{noir && <Mountain size={13} aria-hidden="true"/>}{noir ? 'Endurance · Stamina' : t('Permanent · Earth','Постоянно · Земля')}</span>
        <h3 tabIndex={-1} data-testid="earth-training-heading">{t('Endurance','Выносливость')} {rank}{goal !== undefined && !noir && <> → {rank + 1}</>}</h3>
        <span data-testid="earth-effort">{goal ? t('Effort','Усилия') + ' ' + effort + '/' + goal : t('Drill complete','Тренировка освоена')}</span>
        {goal && <progress aria-label={t('Endurance effort','Усилия на выносливость')} value={effort} max={goal}/>}
      </div>
    </div>
    {staminaCareer && (noir ? <div className="cn-earth-summary"><small>Higher Endurance preserves pace, reach and accuracy as stamina falls. Fresh stats unchanged.</small>
      <details className="cn-earth-explanation"><summary>How fatigue works</summary><small>{staminaCareerBenefit(t)}</small></details></div> : <small>{staminaCareerBenefit(t)}</small>)}
    {remaining !== undefined
      ? <strong className="cn-earth-running-badge" role="status">{state.draft ? t('Paused during match','Пауза на время матча') : t('Training','Тренировка')} · {Math.ceil(remaining/1000)}{t('s',' с')}</strong>
      : <small className="cn-earth-forecast">{noir && !otherActive && goal !== undefined ? afterSession > rank ? `After this completed drill: rank ${rank} → ${afterSession}` : `${goal-effort-credit} more effort to rank ${rank+1} after this drill` : otherActive ? t('Finish the active session first.','Сначала завершите текущее занятие.') : budget || staminaCareer ? t('Completed drills build permanent Endurance rank.','Завершённые занятия повышают постоянный ранг выносливости.') : t('Can steady difficult returns after sustained movement.','Может снизить разброс сложных возвратов после долгого движения.')}</small>}
    {remaining !== undefined && <small data-testid="earth-unfinished-note">{state.draft
      ? t('Waiting for the match to end.', 'Продолжится после окончания матча.')
      : t('Can finish while you’re away.', 'Может завершиться без вас.')} {t('Cancelling keeps earned effort only.', 'Отмена сохраняет только накопленные усилия.')}</small>}
    {((goal !== undefined) || remaining !== undefined) && <button type="button" className="x2-cta" data-testid="convergence-earth"
      disabled={disabled || Boolean(state.draft) || (remaining === undefined && otherActive)}
      onClick={() => act({type: remaining === undefined ? 'train-earth' : 'cancel-earth'})}>
      {remaining === undefined ? <Play size={16} aria-hidden="true"/> : <X size={16} aria-hidden="true"/>}
      {remaining === undefined ? t(`Train ${EARTH_SESSION_SECONDS}s · Free +${credit} effort`,`${EARTH_SESSION_SECONDS} с · Бесплатно +${credit} усилий`) : t('Cancel drill','Отменить тренировку')}
    </button>}
    {budget && goal !== undefined && remaining === undefined && !otherActive && !state.draft &&
      <AthleteTrainerBudget noir={noir} axis="endurance" earthRpg={rpg} state={state} controls={budget} disabled={disabled} ru={ru} t={t} />}
  </div>;
}
