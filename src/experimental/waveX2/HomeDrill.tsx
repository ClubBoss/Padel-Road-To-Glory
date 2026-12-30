import { Dumbbell, Footprints, Pause, Play, Sparkles, Target, X, Zap } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { formatCashCents } from '../../core/economy/ledger';
import type { PrimaryAxisId } from '../../core/types';
import {
  AXES, COACH_CAP, COACH_MS, COACH_RECHARGE_MS, HOME_MS, FOCUSED_HOME_MS, EXTENDED_HOME_MS,
  HOME_EQUIPMENT_COST, creditEffort, effortProgress, homeCredit, homeEffort, startCoach, startHomeProgram, type EffortCurve,
} from '../v10c/development';
import type { DeltaState } from '../w19/deltaEngine';
import { AXIS, trainingClock, type T } from './waveX2Model';
import { ParkedCoachReceipt, type TrainingMatchTarget } from './TrainingMatchHandoff';
import { completedDrill, completedEarthDrill, completedParkedCoach, parkedCoachReceiptVisible, type DrillReceipt, type EarthDrillState } from './drillProgress';
import { HeroFace } from '../heroLook/HeroFace';
import { permanentRank, type RpgState } from '../../lib/legacies/progression';
import { PEAK_HOME_TIERS, PEAK_ROMAN, type PeakMastery } from '../peakMastery/peakMastery';
import type { WorldBlock } from '../careerWorld/model';
import { TrainingChoice, TrainingResult } from './TrainingChoice';
import { clubCoach, drillResult, trainingAxis } from './trainingChoiceModel';
import './homeDrill.css';

export function useDrillReceipt(state: DeltaState, enabled: boolean, curve?: EffortCurve, earth?: EarthDrillState) {
  const previous = useRef({ state, earth });
  const [receipt, setReceipt] = useState<DrillReceipt>();
  const rpg = earth?.rpg, sessionId = earth?.sessionId;
  useEffect(() => {
    const old = previous.current, current = rpg && { rpg, sessionId };
    previous.current = { state, earth: current };
    if (!enabled || state.draft || state.training || state.development?.coach || (state.development?.home && !state.development.home.paused) || sessionId ||
        old.state.athlete.createdAtMs !== state.athlete.createdAtMs || old.state.matchSeq !== state.matchSeq) {
      setReceipt(undefined);
    } else if (state.development?.home?.paused) {
      const completed=completedParkedCoach(old.state,state,curve);
      setReceipt(currentReceipt => completed ?? (parkedCoachReceiptVisible(state,currentReceipt) ? currentReceipt : undefined));
    } else if (old.earth?.sessionId) {
      setReceipt(completedEarthDrill(old.state, state, old.earth, current));
    } else if (old.state !== state && (old.state.development?.coach || old.state.development?.home)) {
      setReceipt(completedDrill(old.state, state, curve));
    }
  }, [enabled, state, curve, rpg, sessionId]);
  return enabled && (!receipt?.parkedCoach || parkedCoachReceiptVisible(state,receipt)) ? receipt : undefined;
}

/** Resolve only the committed new plan, not a no-op or a different saved career. */
export function confirmedHomeDrillStart(before: DeltaState, after: DeltaState | undefined,
  kind: 'home' | 'coach', axis: PrimaryAxisId, long = false): boolean {
  if (!after || before.athlete.createdAtMs !== after.athlete.createdAtMs || before.matchSeq !== after.matchSeq ||
      before.draft || after.draft || before.development?.home || before.development?.coach) return false;
  const expected = (kind === 'coach' ? startCoach(before, axis) : startHomeProgram(before, axis, long)).development?.[kind];
  const saved = after.development?.[kind];
  return Boolean(expected && saved && saved.axis === expected.axis && saved.durationMs === expected.durationMs &&
    saved.effort === expected.effort && !saved.paused && saved.remainingMs > 0 && saved.remainingMs <= expected.durationMs);
}

const icon = {power: Zap, agility: Footprints, control: Target};
export function HomeDrill({noir = false, world, curve, rpg, earthSeconds, completeRpg, nextTrainingUx = false, state, ru, t, open, disabled, receipt, onClose, onTrain, onCoach, onToggle, onStop, onGear, onOptions, onReviewPrimary, practiceReturn, comparePrograms = false, peak}: {
  noir?: boolean;
  /** Career World block, read only for the mentor lesson that asks for a drill. */ world?: WorldBlock;
  /** V0.2: the authoritative effort curve and trainer bonus, so previews match what is credited. */ curve?: EffortCurve;
  rpg?: RpgState; earthSeconds?: number; completeRpg?: boolean; nextTrainingUx?: boolean; state: DeltaState; ru: boolean; t: T; open: boolean; disabled: boolean; receipt?: DrillReceipt;
  onClose: () => void; onTrain: (a: PrimaryAxisId, long: boolean) => void | Promise<boolean>; onCoach: (a: PrimaryAxisId) => void | Promise<boolean>;
  onToggle: () => void; onStop: () => void; /** Omitted in the V0.2 slice, where Home trainers replace the one-off gear. */ onGear?: (a: PrimaryAxisId) => void; onOptions: (a: PrimaryAxisId, keyboard: boolean) => void;
  onReviewPrimary?: (a: PrimaryAxisId, keyboard: boolean) => boolean;
  practiceReturn?: TrainingMatchTarget;
  comparePrograms?: boolean;
  /** RPG & Incremental 3.0 TEST only: capped attributes keep training into Peak Mastery (no rank). */
  peak?: PeakMastery | null;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const trainableMask = AXES.reduce((mask, key, index) => state.athlete.axes[key] < 30 || peak ? mask | (1 << index) : mask, 0);
  const firstTrainable = AXES.find((_, index) => (trainableMask & (1 << index)) !== 0);
  const [axis,setAxis] = useState<PrimaryAxisId>(() => nextTrainingUx ? (noir && !ru ? trainingAxis(state, curve, world) : undefined) ?? firstTrainable ?? 'power' : 'power');
  const [long,setLong] = useState(false);
  const issuing = useRef(false);
  const [startStatus, setStartStatus] = useState<'saving' | 'retry'>();
  function requestStart(start: () => void | Promise<boolean>) {
    if (issuing.current) return;
    issuing.current = true;
    void (async () => {
      try {
        const result = start();
        if (!nextTrainingUx || !result) { await result; return; }
        setStartStatus('saving');
        setStartStatus(await result ? undefined : 'retry');
      } catch {
        if (nextTrainingUx) setStartStatus('retry');
      } finally {
        issuing.current = false;
      }
    })();
  }
  const dev = state.development;
  const program = dev?.coach ?? dev?.home;
  useEffect(() => {
    const d = ref.current;
    if (open && d && !d.open) d.showModal();
    if (!open && d?.open) d.close();
  }, [open]);
  useEffect(() => {
    if (program) setAxis(program.axis);
  }, [program?.axis]);
  const hasProgram = Boolean(program);
  useEffect(() => {
    if (!open || !nextTrainingUx || hasProgram || !firstTrainable) return;
    setAxis(previous => trainableMask & (1 << AXES.indexOf(previous)) ? previous : firstTrainable);
  }, [open, nextTrainingUx, hasProgram, firstTrainable, trainableMask]);
  if (!dev || !open) return <dialog ref={ref} className="hd-sheet" />;
  const a = program?.axis ?? axis;
  const names = { ...AXIS[ru ? 'ru' : 'en'], endurance: t('Endurance', 'Выносливость') };
  const effects = {
    power: t('Strike speed', 'Скорость удара'),
    agility: t('Court coverage', 'Движение по корту'),
    control: t('Shot accuracy', 'Точность удара'),
  };
  const gear = dev.equipment.includes(a);
  const rank = (key: PrimaryAxisId) => state.athlete.axes[key] + (rpg ? permanentRank(rpg, key) : 0);
  const v = rank(a);
  const atPeak = Boolean(peak) && state.athlete.axes[a] >= 30;
  const capped = state.athlete.axes[a] >= 30 && !atPeak;
  const peakAxis = atPeak ? peak!.axes.find(x => x.axis === a) : undefined;
  const { effort: progress, goal } = effortProgress(state, a, curve);
  const gain = homeCredit(state, a, long, curve);
  const blocked = disabled || startStatus === 'saving' || capped || Boolean(state.draft || state.training);
  const earthRunning = completeRpg && earthSeconds !== undefined;
  const remaining = program ? Math.ceil(program.remainingMs/1000) : 0;
  const clock = `${Math.floor(remaining/60)}:${String(remaining%60).padStart(2,'0')}`;
  const completion = program ? program.effort + (curve?.bonus(program,dev.coach ? 'coach' : 'home') ?? 0) : 0;
  const stoppedClock = Boolean(program?.paused || state.draft);
  const coach = !program ? startCoach(state,a).development?.coach : undefined;
  const refill = Math.ceil((COACH_RECHARGE_MS-dev.rechargeMs)/60000);
  const compare = comparePrograms && nextTrainingUx && Boolean(curve) && !blocked && !earthRunning && !program;
  const baseRank = state.athlete.axes[a];
  const developed = rpg ? permanentRank(rpg, a) : 0;
  const coachEffort = coach ? coach.effort + Math.max(0, Math.floor(curve?.bonus(coach, 'coach') ?? 0)) : 0;
  /** At the cap only the trainer share of a drill counts, and only toward Peak Mastery. */
  const peakGain = (isLong: boolean) => homeCredit(state, a, isLong, curve) - homeEffort(state, a) * (isLong ? 5 : 1);
  const quote = (effort: number) => {
    if (peakAxis) return t(`+${Math.max(0, effort - homeEffort(state, a))} Peak Mastery · rank stays ${baseRank}`,
      `+${Math.max(0, effort - homeEffort(state, a))} к мастерству пика · ранг остаётся ${baseRank}`);
    const after = creditEffort(state, a, effort, curve);
    const next = effortProgress(after, a, curve);
    if (next.goal === 0) return t(`Base rank ${after.athlete.axes[a]} (MAX) · excess not kept`,
      `Базовый ранг ${after.athlete.axes[a]} (МАКС) · остаток не сохраняется`);
    const label = t(`+${effort} effort`, `+${effort} усилий`);
    return after.athlete.axes[a] === baseRank
      ? t(`${label} · ${next.goal - next.effort} to next base rank`, `${label} · ${next.goal - next.effort} до нового ранга`)
      : t(`${label} · Base rank ${after.athlete.axes[a]}`,
        `${label} · Базовый ранг ${after.athlete.axes[a]}`);
  };

  const noirUi = noir && !ru, choice = noirUi && Boolean(curve) && !capped && !atPeak;
  const result = noirUi && receipt && !program ? drillResult(state, rpg, curve, receipt) : undefined;

  return <dialog ref={ref} className="hd-sheet" data-court-noir-drill={noirUi || undefined} aria-labelledby="hd-title" data-testid="hd-sheet"
    onCancel={e => {e.preventDefault(); onClose();}} onClick={e => {if (e.target === e.currentTarget) onClose();}}>
    <section className="hd-body">
      <header className="hd-head">
        {noirUi && dev.coach ? <img src={clubCoach(state).src} width={38} height={38} alt=""/> : <HeroFace width={noirUi ? 38 : 42} height={noirUi ? 38 : 42} alt="" aria-hidden="true"/>}
        <div>
          <div className="hd-kicker"><Dumbbell size={13} aria-hidden="true"/>{noirUi ? 'Free home drills' : t('HOME BASE','ДОМ')}</div>
          <h2 id="hd-title">{program ? dev.coach ? noirUi ? `Session with ${clubCoach(state).name}` : t('Coach session','Занятие с тренером') : t('Training session','Тренировка') : t('Train at home','Тренировка дома')}</h2>
        </div>
        <button autoFocus type="button" className="hd-close" onClick={onClose} aria-label={t('Close training','Закрыть тренировки')}><X size={19}/></button>
      </header>
      {!program && <div className="hd-axes" role="group" aria-label={noirUi ? 'Attribute to train' : t('Permanent attributes','Постоянные характеристики')}>{AXES.map(key => {
        const Icon = icon[key];
        return <button type="button" key={key} data-axis={noirUi ? key : undefined} aria-pressed={a===key} data-testid={`hd-axis-${key}`} onClick={() => setAxis(key)}>
          <Icon size={17} aria-hidden="true"/><span>{names[key]}</span><strong>{rank(key)}</strong>
        </button>;
      })}</div>}
      {result && receipt && <TrainingResult receipt={receipt} result={result} target={practiceReturn} />}
      {choice ? <TrainingChoice axis={a} state={state} rpg={rpg} curve={curve} world={world} idle={!program && !earthRunning && !state.draft && !state.training}
        pending={program ? completion : undefined} disabled={blocked} quiet={Boolean(result && receipt?.gain && practiceReturn)} start={kind => requestStart(() => kind === 'coach' ? onCoach(a) : onTrain(a, kind === 'focus'))}
        ids={{ pick: { coach: 'hd-coach', home: 'hd-short', focus: 'hd-long' }, start: { coach: 'hd-start', home: 'hd-start', focus: 'hd-start' }, effort: 'hd-effort' }} />
      : <div className={noirUi ? 'hd-progress hd-noir-hero' : 'hd-progress'} data-axis={noirUi ? a : undefined}>
        <div className="hd-progress-copy">
          <div className="hd-line"><strong>{noirUi
            ? <>Base <span className="hd-rank-step">{capped || atPeak ? `${baseRank}` : `${baseRank} → ${baseRank + 1}`}</span></>
            : <>{t('Base','База')} · {names[a]} {comparePrograms ? baseRank : v}</>}</strong>
            <span data-testid="hd-effort">{peakAxis ? peakAxis.next === null ? t(`Peak ${PEAK_ROMAN[peakAxis.tier - 1]} · complete`, `Пик ${PEAK_ROMAN[peakAxis.tier - 1]} · завершено`)
              : `${t('Peak', 'Пик')} ${peakAxis.effort}/${peakAxis.next}` : capped ? t('Max','Макс') : `${t('Effort','Усилия')} ${progress}/${goal}`}</span>
          </div>
          {peakAxis && <small className="hd-peak" data-testid="hd-peak">{peakAxis.tier
            ? t(`Peak Mastery ${PEAK_ROMAN[peakAxis.tier - 1]}`, `Мастерство пика ${PEAK_ROMAN[peakAxis.tier - 1]}`)
            : t('Peak Mastery: the rank is maxed, trainer effort still counts', 'Мастерство пика: ранг максимален, усилия тренажёров идут в зачёт')}
            {peakAxis.homeLimited ? peak!.homeCap>=PEAK_HOME_TIERS
              ? t(' · build the next Legacy Wing at your final home to raise the ceiling',' · постройте следующее крыло наследия в последнем доме, чтобы поднять предел')
              : t(` · your home reaches tier ${peak!.homeCap}: move to raise it`, ` · дом позволяет уровень ${peak!.homeCap}: переезд поднимет его`)
              : t(' · recognition only, no stat change', ' · только признание, без изменения характеристик')}</small>}
          {peakAxis ? <progress aria-label={t('Trainer effort toward the next Peak Mastery tier','Усилия до следующего уровня мастерства пика')} max={peakAxis.next ?? 1} value={peakAxis.next === null ? 1 : Math.min(peakAxis.effort, peakAxis.next)}/>
            : <progress aria-label={t('Earned effort toward the next attribute rank','Усилия до повышения характеристики')} max={comparePrograms && capped ? 1 : goal} value={capped ? (comparePrograms ? 1 : goal) : progress}/>}
          {noirUi ? <div className="hd-noir-meta">
            <small>{effects[a]}</small>
            {comparePrograms && developed > 0 && <span className="hd-dev-pill">Development +{developed} · separate</span>}
          </div> : <small>{effects[a]}{!capped && !atPeak && t(` · ${goal-progress} more to reach ${(comparePrograms ? baseRank : v)+1}`,` · ещё ${goal-progress} до ${(comparePrograms ? baseRank : v)+1}`)}
            {comparePrograms && developed > 0 && <> · {t(`Development +${developed}`, `Развитие +${developed}`)}</>}</small>}
        </div>
        {noirUi && <div className="hd-noir-art-wrap"><span className="tc-exercise-art" data-axis={a} aria-hidden="true"><img className="hd-noir-art" src={`/assets/career-art/home/${{ power: 'pushups', agility: 'footwork', control: 'wall' }[a]}.webp`} alt="" width={320} height={320} decoding="async" draggable={false} /></span></div>}
      </div>}
      {program ? <>
        {nextTrainingUx && !earthRunning && <ParkedCoachReceipt state={state} receipt={receipt} t={t} ru={ru} />}
        <div className="hd-timer" data-testid="hd-timer" data-paused={stoppedClock || undefined}>
          <div className="hd-timer-status">
            {noirUi && <span className="hd-live-dot" aria-hidden="true" />}
            <strong>{stoppedClock ? trainingClock(state,program,t) + (nextTrainingUx ? ' · ' + clock : '') : clock}</strong>
          </div>
          <span>{capped ? t('Max','Макс') : atPeak ? t(`+${Math.max(0, completion - program.effort)} Peak Mastery on completion`, `+${Math.max(0, completion - program.effort)} к мастерству пика по завершении`)
            : t(`+${completion} effort on completion`,`+${completion} усилий по завершении`)}</span>
        </div>
        {!dev.coach && <div className="hd-two">
          <button className="hd-main" type="button" onClick={onToggle} disabled={disabled || Boolean(state.draft)} data-testid="hd-toggle">
            {program.paused ? <Play size={15}/> : <Pause size={15}/>} {program.paused ? t('Resume','Продолжить') : t('Pause','Пауза')}
          </button>
          <button type="button" onClick={onStop} disabled={disabled || Boolean(state.draft)} data-testid="hd-stop">
            {t('Stop this drill','Остановить занятие')}
          </button>
        </div>}
        <p className="hd-hint" data-testid="hd-away-active">{completeRpg
          ? program.paused ? t('Paused · resume to keep training.', 'Пауза · возобновите занятие для продолжения.')
            : nextTrainingUx && state.draft ? t('Training resumes after the match.','Тренировка продолжится после матча.')
            : t('This session can finish while you’re away. Matches pause training.', 'Занятие может завершиться без вас. Матчи ставят тренировку на паузу.')
          : t('Training pauses in a match.','Таймер ставится на паузу на время матча.')}{!dev.coach && <> {nextTrainingUx ? t('An unfinished drill gives no effort.','Незаконченное занятие не даст усилий.') : t('Stopping keeps earned effort.', 'При остановке накопленные усилия сохраняются.')}</>}</p>
      </> : <>
        {receipt && !result && <p className="hd-receipt" role="status">{t('Done','Готово')} · {receipt.gain
          ? `${names[receipt.axis]} +${receipt.gain}`
          : t(`+${receipt.effort} effort · ${names[receipt.axis]}`,`+${receipt.effort} усилий · ${names[receipt.axis]}`)}</p>}
        {state.draft && <p className="hd-hint">{t('Finish this match to train.', 'Завершите матч для тренировки.')}</p>}
        {!choice && <><div className={compare ? 'hd-two hd-time-quotes' : 'hd-two'} role="group" aria-label={t('Duration','Длительность')}>
          <button type="button" data-testid="hd-short" aria-pressed={!long} onClick={() => setLong(false)}>{HOME_MS/60000} {t('min','мин')}
            {compare && <small data-testid="hd-short-quote">{quote(homeCredit(state, a, false, curve))}</small>}</button>
          <button type="button" data-testid="hd-long" aria-pressed={long} onClick={() => setLong(true)}>
            {(state.world?.functional ? FOCUSED_HOME_MS : EXTENDED_HOME_MS)/60000} {t('min','мин')}
            {compare && <small data-testid="hd-focus-quote">{quote(homeCredit(state, a, true, curve))}</small>}
          </button>
        </div>
        <button className="hd-main" type="button" disabled={blocked || earthRunning} onClick={() => requestStart(() => onTrain(a,long))} data-testid="hd-start">
          <Play size={16} aria-hidden="true"/>{t('Start free','Начать бесплатно')}
          {atPeak ? <span data-testid="hd-peak-gain">+{peakGain(long)} {t('Peak','пик')}</span> : !capped && <span>+{gain} {t('effort','усилий')}</span>}
        </button>
        <button type="button" className="hd-coach" disabled={blocked || earthRunning || !coach} data-testid="hd-coach" onClick={() => requestStart(() => onCoach(a))}>
          <span className="hd-coach-lead">
            {noirUi && <i className="hd-coach-ico" aria-hidden="true"><Sparkles size={15} /></i>}
            <span><strong>{t('Coach','Тренер')}</strong>{coach && <small>{COACH_MS/1000}{t('s',' с')} · {noirUi ? `+${coachEffort} effort` : compare ? t('Uses 1 free visit', '1 бесплатный визит') : t(`+${coach.effort} effort`, `+${coach.effort} усилий`)}</small>}
              {compare && coach && !noirUi && <small data-testid="hd-coach-quote">{quote(coachEffort)}</small>}</span>
          </span>
          <span className="hd-coach-visits">
            {noirUi && <span className="hd-visit-pips" aria-hidden="true">{Array.from({ length: COACH_CAP }, (_, i) => <i key={i} data-filled={i < dev.appointments || undefined} />)}</span>}
            <span>{dev.appointments}/{COACH_CAP}</span>
          </span>
        </button></>}
        {startStatus && <p className="hd-hint" role={startStatus === 'saving' ? 'status' : 'alert'} data-testid="hd-start-status">
          {startStatus === 'saving'
            ? t('Waiting for the session to save.', 'Ожидаем сохранения занятия.')
            : t('No new session was confirmed. Review the current session or try again.', 'Новое занятие не подтверждено. Проверьте текущую тренировку или попробуйте снова.')}
        </p>}
        {earthRunning ? <p className="hd-hint" role="status">{t('Endurance training is active.','Идёт тренировка выносливости.')}</p>
          : noirUi ? <details className="hd-noir-note">
              <summary>Drill &amp; away-session rules{dev.appointments < COACH_CAP ? ` · next visit in ${refill} min` : ''}</summary>
              <p className="hd-hint">Free · shared across skills{dev.appointments < COACH_CAP && ` · next in ${refill} min`}</p>
              {completeRpg && <p className="hd-hint" data-testid="hd-away-start">
                Started sessions can finish while you’re away. No sets start by themselves.
              </p>}
            </details>
          : <>
              <p className="hd-hint">{t('Free · shared across skills', 'Бесплатно · общие занятия')}
                {dev.appointments < COACH_CAP && t(` · next in ${refill} min`,` · ещё через ${refill} мин`)}</p>
              {completeRpg && <p className="hd-hint" data-testid="hd-away-start">
                {t('Started sessions can finish while you’re away. No sets start by themselves.', 'Начатые занятия могут завершиться без вас. Сеты сами не начинаются.')}
              </p>}
            </>}
        {practiceReturn?.mode === 'live' && !result && !disabled && !state.draft && !state.training && !earthRunning && startStatus !== 'saving' &&
          <button type="button" className="hd-skip" data-testid="hd-decline-practice"
            aria-label={t(`Skip drill · ${practiceReturn.rival} match setup`, `Пропустить тренировку · подготовка к матчу с ${practiceReturn.rival}`)}
            onClick={event => {
              if (issuing.current) return;
              ref.current?.close();
              practiceReturn.open(event.detail === 0);
            }}>{t(`Skip drill · ${practiceReturn.rival}`, `Без тренировки · ${practiceReturn.rival}`)}</button>}
        <div className="hd-details">
          {onGear && <button type="button" disabled={blocked || gear || state.athlete.economy.cashCents < HOME_EQUIPMENT_COST} data-testid="hd-gear" onClick={() => onGear(a)}>
            {gear ? t('Gear owned','Инвентарь куплен') : t('Home gear','Тренажёр') + ' ' + formatCashCents(HOME_EQUIPMENT_COST) + ' · ' + (long ? '60 → 90' : '12 → 18')}
          </button>}
          {completeRpg && nextTrainingUx && onReviewPrimary && !blocked && !earthRunning && <button type="button"
            data-testid="hd-review-primary" onClick={event => {
              if (issuing.current || !onReviewPrimary(a, event.detail === 0)) return;
              // Release modal inertness before the destination layout effect focuses the new axis.
              ref.current?.close();
            }}>
            <span>{t(`Review ${names[a]} drills`, `К тренировкам: ${names[a]}`)}</span><span aria-hidden="true">›</span>
          </button>}
          <button type="button" onClick={event => { ref.current?.close(); onOptions(a, event.detail === 0); }} data-testid="hd-options"><span>{rpg ? t('Endurance', 'Выносливость') + ' ' + permanentRank(rpg, 'endurance') + ' · ' +
            (earthSeconds === undefined ? t('Athlete', 'Атлет') : earthSeconds + t('s', ' с')) : t('XP & details','XP и детали')}</span><span aria-hidden="true">›</span></button>
        </div>
      </>}
    </section>
  </dialog>;
}
