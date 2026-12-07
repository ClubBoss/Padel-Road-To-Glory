import './development.css';
import { useState } from 'react';
import { AXES, COACH_CAP, COACH_RECHARGE_MS, HOME_EQUIPMENT_COST, HOME_MS, EXTENDED_HOME_MS, FOCUSED_HOME_MS, cancelHomeProgram, effortGoal, homeEffort, startCoach, startHomeProgram, toggleHomeProgram } from './development';
import { buyHomeTrainingEquipment, type DeltaState } from '../w19/deltaEngine';
import type { PrimaryAxisId } from '../../core/types';
import { formatCashCents } from '../../core/economy/ledger';

const labels = { power:['Power','Сила'], agility:['Agility','Ловкость'], control:['Control','Контроль'] } as const;
const lessons = { power:['Net finishing','Завершение у сетки'], agility:['Glass recovery','Защита от стекла'], control:['Lob placement','Точность свечи'] } as const;
const items = { power:['Dumbbell set','Набор гантелей'], agility:['Footwork ladder','Координационная лестница'], control:['Target practice board','Мишень для точности'] } as const;
const btn = 'min-h-[44px] rounded-lg padel-control px-3 py-2 text-sm font-semibold disabled:opacity-45';
type Props = { state: DeltaState; active: boolean; russian: boolean; action: (fn:(s:DeltaState)=>DeltaState, origin?:string)=>void };
export function DevelopmentPanel({state,active,russian,action}: Props) {
  const [axis,setAxis] = useState<PrimaryAxisId>('control');
  const t = (en:string,ru:string) => russian ? ru : en;
  const name = (a:PrimaryAxisId) => labels[a][russian?1:0];
  const d = state.development;
  if (!d) return null;
  const current = d.coach ?? d.home;
  const target = state.athlete.axes[axis];
  const owned = d.equipment.includes(axis);
  const blocked = !active || Boolean(state.draft || state.training);
  return <section data-testid="v10c-development" className="rounded-xl padel-inset p-3 flex flex-col gap-3" aria-label={t('Athlete development','Развитие спортсмена')}>
    <div><h3 className="font-bold">{t('Your training corner','Ваш тренировочный уголок')}</h3><p className="text-xs">{t('Choose what to improve. Training raises permanent attributes, not match XP.','Выберите направление. Тренировки повышают постоянные характеристики, а не матчевый опыт.')}</p></div>
    <div className="v10c-focus-grid" role="group" aria-label={t('Training focus','Направление тренировки')}>
      {AXES.map(a=><button key={a} type="button" className={btn+' min-w-0 !px-1'} aria-pressed={axis===a} onClick={()=>setAxis(a)}>
        <span className="block text-xs">{name(a)}</span><strong>{state.athlete.axes[a]}</strong>
        <progress className="w-full h-1 block" aria-label={name(a)} max={effortGoal(state,a)} value={state.athlete.axes[a]===30?effortGoal(state,a):d.effort[a]}/>
      </button>)}
    </div>
    <div className="flex flex-col gap-1"><strong>{name(axis)} {target}{target<30?' → '+(target+1):''}</strong>
      <p className="text-xs">{target===30?t('Fully developed','Максимальный уровень'):t('Permanent training progress','Прогресс постоянного развития')+' · '+d.effort[axis]+'/'+effortGoal(state,axis)}</p></div>
    {current && <div data-testid="v10c-active-program" className="rounded-lg padel-panel p-2 flex flex-col gap-2">
      <p className="text-sm font-semibold">{d.coach?t('Coaching','Тренер'):t('Home practice','Домашняя тренировка')} · {name(current.axis)} · {Math.ceil(current.remainingMs/1000)}s</p>
      <progress className="w-full h-2" aria-label={t('Training completion','Завершение тренировки')} max={current.durationMs} value={current.durationMs-current.remainingMs}/>
      <p className="text-xs">{state.draft?t('Paused for your match.','Пауза на время матча.'):current.paused?t('Paused.','На паузе.'):t('Permanent development on completion: ','Постоянное развитие после завершения: ')+'+'+current.effort}</p>
      {d.coach && d.home && !d.home.paused && <p className="text-xs">{t('Home practice resumes after coaching.','Домашняя тренировка продолжится после занятия с тренером.')}</p>}
      {!d.coach && <div className="grid grid-cols-2 gap-1"><button className={btn} disabled={blocked} onClick={()=>action(toggleHomeProgram)}>{current.paused?t('Resume','Продолжить'):t('Pause','Пауза')}</button><button className={btn} disabled={!active || Boolean(state.world?.functional&&state.draft)} onClick={()=>action(cancelHomeProgram)}>{t('Cancel','Отменить')}</button></div>}
    </div>}
    {state.training && <p className="text-xs">{t('Your previous court drill is finishing first.','Сначала завершится прежняя тренировка на корте.')}</p>}
    {!current && <><button data-testid="v10c-start-home" className={btn+' sunny-primary'} disabled={blocked || target===30} onClick={()=>action(s=>startHomeProgram(s,axis))}>{t('Train free','Тренироваться бесплатно')} · +{homeEffort(state,axis)} / {HOME_MS/1000}s</button><button data-testid="v10c-start-extended" className={btn} disabled={blocked || target===30} onClick={()=>action(s=>startHomeProgram(s,axis,true))}>{t('Extended practice','Длительная тренировка')} · +{homeEffort(state,axis)*5} / {(state.world?.functional?FOCUSED_HOME_MS:EXTENDED_HOME_MS)/60000} {t('min','мин')}</button></>}
    <details className="border-t border-white/15 pt-1">
      <summary className="min-h-[44px] cursor-pointer flex items-center justify-between text-sm font-bold">{t('Coach Elena','Тренер Елена')}<span>{d.appointments}/{COACH_CAP}</span></summary>
      <p className="text-xs">{t('Optional targeted coaching · +24 permanent progress / 30s. Free appointments restore over time; unused appointments do not expire.','Необязательное целевое занятие · +24 к развитию / 30 с. Бесплатные занятия восстанавливаются со временем и не сгорают.')}</p>
      {d.appointments<COACH_CAP && <p className="text-xs">{t('Next appointment in','Следующее занятие через')} {Math.ceil((COACH_RECHARGE_MS-d.rechargeMs)/60000)} {t('min','мин')}</p>}
      <button data-testid="v10c-start-coach" className={btn+' w-full mt-2'} disabled={blocked || Boolean(d.coach) || !d.appointments || target===30} onClick={()=>action(s=>startCoach(s,axis))}>{lessons[axis][russian?1:0]} · +24</button>
    </details>
    <details className="border-t border-white/15 pt-1">
      <summary className="min-h-[44px] cursor-pointer flex items-center justify-between text-sm font-bold">{t('Improve your training corner','Улучшить тренировочный уголок')}<span>{d.equipment.length}/3</span></summary>
      <p className="text-sm font-semibold">{items[axis][russian?1:0]}</p>
      <p className="text-xs">{owned?t('Installed · stays with you when you move.','Установлено · сохраняется при переезде.'):t('Future practice: +12 → +18 (extended: +60 → +90). Moves with you.','Будущие тренировки: +12 → +18 (длительные: +60 → +90). Сохраняется при переезде.')}</p>
      <button data-testid="v10c-buy-training-equipment" className={btn+' w-full mt-2'} disabled={blocked || owned || state.athlete.economy.cashCents<HOME_EQUIPMENT_COST} onClick={()=>action(s=>buyHomeTrainingEquipment(s,axis))}>{owned?t('Owned','Куплено'):t('Install','Установить')+' · '+formatCashCents(HOME_EQUIPMENT_COST)}</button>
    </details>
  </section>;
}
