import { CONVERGENCE_SCALE, setupBuilds, type SportingSetup } from '../livePractice/sportingSetup';
import { axis as kernelAxis } from '../livePractice/simulation';
import { OrdinaryKitComparison } from './OrdinaryKitComparison';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import './sportChoiceCards.css';
import { KitIcon } from './PlaytestKit';
import { careerWorldPage } from '../careerWorld/flag';
import { ItemPick } from '../careerWorld/ItemPick';
import { GearSlotPicker } from './GearSlotPicker';
import { archiveModelName } from '../bplus/archiveLabels';
import { ARCHIVE_SLOTS, type ArchiveLoadout } from '../bplus/archive';
import { DELTA_AXES, type DeltaState } from '../w19/deltaEngine';
import { SLOT, gearValue, signedGear } from './gearCompare';
import { createKitComparison, createKitFitting, nextComparedKit, kitFittingCommitted, kitFittingPreview, kitFittingSlots, type KitComparison, type KitFitting } from './kitFitting';
import type { TrainingMatchTarget } from './TrainingMatchHandoff';
import { focusKitFitting, focusableAxes, kitLean } from './kitFocus';
import { OwnedKitPresets } from './OwnedKitPresetsPanel';
import { AXIS, type T } from './waveX2Model';
import { OwnWarmupDialog } from './OwnWarmupDialog';
import { compareSportingKitContacts, type kitWarmup, type sportingKitWarmup } from './kitWarmup';

/** Only the guarded ordinary Matchday mount offers a one-slot fitting. */
 /** The actual court-law input used by the kernel, including the rival-kit deduction,
 * the plan, talent lean and any frozen Prime form. Show the same bounded scale as its shot functions. */
export const startingAxis = (setup: SportingSetup, axis: typeof DELTA_AXES[number]) => {
  if (!setup.kitLawV1) return setup.athletes[0].effective[axis].toFixed(2);
  const value = setupBuilds(setup, CONVERGENCE_SCALE).alex![axis];
  return (kernelAxis(value) * 5 + 5).toFixed(2);
};
export const MatchdayKitFittingScope = createContext<{
  warmup?: { key: string; project: (fitting: KitFitting) => ReturnType<typeof kitWarmup> | ReturnType<typeof sportingKitWarmup> };
} | undefined>(undefined);

type Request = { kit: KitFitting; rival?: string; mode?: TrainingMatchTarget['mode']; destination?: 'original' | 'alternate'; seed?: KitFitting };

export function SportingKitCards({fitting,matched,t,ru,onTry}:{fitting:KitFitting;matched?:ReturnType<typeof compareSportingKitContacts>;t:T;ru:boolean;
  onTry:(kit:'worn'|'proposed',button:HTMLButtonElement)=>void}) {
  const changed=Object.keys(fitting.changes) as (keyof ArchiveLoadout)[];
  const lang=ru?'ru':'en';
  return <div className="sport-choice-grid" data-testid="wx-kit-choice-cards">
    {(['worn','proposed'] as const).map(kit=>{
      const hit=matched?.[kit];
      const shot=hit?.action==='smash'?t('Smash','Смэш'):hit?.action==='bandeja'?t('Bandeja','Бандеха'):t('Return','Возврат');
      return <article className="sport-choice-card" data-choice={kit} key={kit}>
        <h4>{kit==='worn'?t('Worn kit','Надетый комплект'):t('Proposed kit','Примерка')}</h4>
        <span className="sport-choice-tag">{kit==='worn'?t('Currently equipped','Сейчас надето'):t('Not equipped','Не надето')}</span>
        <ul className="sport-choice-items">{changed.map(slot=>{
          const model=kit==='worn'?fitting.worn[slot]:fitting.changes[slot];
          return <li className="sport-choice-item" key={slot} data-model={model}>
            <span className="sport-choice-icon"><KitIcon slot={slot} id={model}/></span>
            <span>{model?archiveModelName(t,model,true):t('Starter','Стартовый')+' · '+SLOT[lang][slot]}</span>
          </li>;
        })}</ul>
        {matched && <p className="sport-choice-measured">{hit?<><span>{shot}</span><br/><b>{hit.speed.toFixed(2)} {t('m/s','м/с')}</b></>:t('No Alex contact','Без удара Алекса')}</p>}
        <button type="button" className="x2-btn is-small is-quiet" data-testid={'wx-kit-practice-'+kit}
          onClick={e=>onTry(kit,e.currentTarget)}>{kit==='worn'?t('Try worn kit','Проверить надетый комплект'):t('Try proposed kit','Проверить выбранный комплект')}</button>
      </article>;
    })}
  </div>;
}

export function KitFittingPanel({ state, disabled, ru, t, target, presetNamespace, confirm, preferAxis, initialFitting, effect, effectDetails, explainUnavailable = false, courtNoir = false, embedded = false }: {
  /** Gear launches a sheet even when its slot choices are still limited. */
  explainUnavailable?: boolean; courtNoir?:boolean; embedded?:boolean;
  /** Career World: what the whole kit gives on court, drawn instead of the bonus tables. */
  effect?: (kit: ArchiveLoadout) => ReactNode;
  /** Optional exact comparison after the primary decisions, for the casual wardrobe only. */
  effectDetails?: (kit: ArchiveLoadout) => ReactNode;
  /** The build chosen on the Athlete tab: its kit goal is listed first. Only reorders and labels. */
  preferAxis?: 'power' | 'agility' | 'control';
  initialFitting?: KitFitting;
  state: DeltaState;
  disabled: boolean;
  ru: boolean;
  t: T;
  target?: TrainingMatchTarget;
  presetNamespace?: string;
  confirm: (fitting: KitFitting) => Promise<boolean>;
}) {
  const [storedRequest, setRequest] = useState<Request | undefined>(() => initialFitting && kitFittingPreview(state, initialFitting)
    ? { kit: initialFitting, seed: initialFitting, rival: target?.rival, mode: target?.mode } : undefined);
  const outerDetails = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (initialFitting && outerDetails.current) outerDetails.current.open = true;
  }, [initialFitting]);
  const [comparison, setComparison] = useState<KitComparison>();
  const [phase, setPhase] = useState<'saving' | 'reported' | 'failed'>();
  const pending = useRef(false);
  const seedExpired = Boolean(storedRequest?.seed && storedRequest.seed !== initialFitting);
  const request = seedExpired ? undefined : storedRequest;
  useEffect(() => {
    if (seedExpired) {
      setRequest(undefined);
      setComparison(undefined);
      setPhase(undefined);
    }
  }, [seedExpired]);
  const [warmupSession, setWarmupSession] = useState<{ key: string; kit: 'worn' | 'proposed' }>();
  const warmupOpener = useRef<HTMLButtonElement | null>(null);
  const slots = kitFittingSlots(state);
  const [shownSlot, setShownSlot]=useState<keyof ArchiveLoadout>();
  const activeSlot=slots.find(x=>x.slot===shownSlot)??slots[0];
  const noirPickedSlot: keyof ArchiveLoadout = shownSlot ?? activeSlot?.slot ?? 'racket';
  const noirSlotEntry = slots.find(x => x.slot === noirPickedSlot);
  const matchday = useContext(MatchdayKitFittingScope);
  const singleMatchdaySlot = matchday && slots.length === 1 ? slots[0]?.slot : undefined;
  const singleWorn = singleMatchdaySlot && state.archive?.equipped[singleMatchdaySlot];
  const singleOwnedRacket = singleMatchdaySlot === 'racket' && Boolean(singleWorn);
  const lang = ru ? 'ru' : 'en';
  const saved = phase === 'reported' && request && kitFittingCommitted(state, request.kit);
  const sameTarget = !request || (request.rival === target?.rival && request.mode === target?.mode);
  const preview = request && !saved ? kitFittingPreview(state, request.kit) : undefined;
  const waiting = phase === 'saving' || (phase === 'reported' && !saved && Boolean(preview) && sameTarget);
  const alternate = saved && comparison && sameTarget ? nextComparedKit(state, comparison) : undefined;
  const focusChoices = !saved && sameTarget && (!request || preview) ? focusableAxes(state, request?.kit) : [];
  const warmups = !disabled && !waiting && sameTarget && preview && request && matchday?.warmup?.project(request.kit);
  const warmupKey = warmups && JSON.stringify([matchday?.warmup?.key, request?.kit, warmups.worn.builds.alex, warmups.proposed.builds.alex]);
  const [matchedRead,setMatchedRead]=useState<{key:string;results:ReturnType<typeof compareSportingKitContacts>}>();
  const sportingCompare=warmups && warmups.worn.sportingWarmup && warmups.proposed.sportingWarmup && warmups.worn.sportingWarmupInitialFeed===warmups.proposed.sportingWarmupInitialFeed ? warmups as NonNullable<ReturnType<typeof sportingKitWarmup>> : undefined;
  const liveWarmup = warmupSession && warmups && warmupSession.key === warmupKey ? warmups[warmupSession.kit] : undefined;
  useEffect(() => {
    if (warmupSession && warmupSession.key !== warmupKey) setWarmupSession(undefined);
    if (matchedRead && matchedRead.key !== warmupKey) setMatchedRead(undefined);
  }, [warmupSession, warmupKey, matchedRead]);
  const closeWarmup = () => {
    setWarmupSession(undefined);
    requestAnimationFrame(() => warmupOpener.current?.focus({preventScroll:true}));
  };
  if (slots.length < 2 && !singleMatchdaySlot && !request) return explainUnavailable
    ? <p className="x2-small" data-testid="wx-kit-fit-unavailable">{state.draft || state.tour?.active
      ? 'Finish your prepared set or active event before fitting a kit.'
      : courtNoir ? `Unworn choices in ${slots.length}/2 slots. You can compare a single item in Gear; kit fitting opens with choices in two different slots.` : 'A kit fitting needs unworn choices in two different equipment slots. Review individual items in Gear until then.'}</p>
    : null;
  const wornLean = kitLean(state.archive?.equipped ?? {});
  const leanText = wornLean.lean === 'empty' ? t('Worn kit has no recorded bonuses.', 'У надетого комплекта нет учтённых бонусов.')
    : wornLean.lean === 'balanced' ? t('No single bonus dominates the worn kit.', 'В надетом комплекте нет явно ведущего бонуса.')
    : t(`Worn kit bonuses lean toward ${AXIS.en[wornLean.lean]}.`, `Бонусы надетого комплекта смещены к оси «${AXIS.ru[wornLean.lean]}».`);
  const change = (slot: keyof ArchiveLoadout, selected: ArchiveLoadout[keyof ArchiveLoadout]) => {
    if (disabled || pending.current || waiting || (request && !preview && !saved)) return;
    setComparison(undefined);
    const choices = saved ? {} : { ...request?.kit.changes };
    if (selected) choices[slot] = selected;
    else delete choices[slot];
    const kit = createKitFitting(state, choices);
    setPhase(undefined);
    setRequest(kit ? { kit, seed: request?.seed, rival: target?.rival, mode: target?.mode } : undefined);
  };
  const clear = () => {
    if (pending.current || waiting) return;
    setPhase(undefined);
    setComparison(undefined);
    setRequest(undefined);
  };
  const save = async () => {
    if (!request || !preview || disabled || pending.current || waiting || !sameTarget) return;
    pending.current = true;
    const pair = request.destination ? comparison : createKitComparison(state, request.kit);
    setPhase('saving');
    try {
      const committed = await confirm(request.kit);
      if (committed) setComparison(pair);
      setPhase(committed ? 'reported' : 'failed');
    } catch {
      setPhase('failed');
    } finally {
      pending.current = false;
    }
  };
  const focusRow = focusChoices.length > 0 && <div data-testid="wx-kit-focus">
        {!effect && <p className="x2-small" data-testid="wx-kit-lean">{leanText}</p>}
        <p className="x2-small">{effect ? t('Or fill the kit for one goal:', 'Или соберите комплект под одну цель:') : request
          ? t('Own choices stay. Fill other slots for one goal:', 'Выбранные вещи останутся. Дополните другие слоты под цель:')
          : t('Or review owned upgrades for one goal:', 'Или посмотрите свои улучшения под одну цель:')}</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {[...focusChoices].sort((a, b) => Number(b === preferAxis) - Number(a === preferAxis)).map(axis => <button key={axis} type="button" className="x2-btn is-small is-quiet"
            style={{ minHeight: 44 }} data-testid={`wx-kit-focus-${axis}`} disabled={disabled || waiting || !sameTarget}
            onClick={() => {
              const fitting = focusKitFitting(state, axis, request?.kit);
              if (!fitting || disabled || pending.current || waiting || !sameTarget) return;
              setComparison(undefined);
              setPhase(undefined);
              setRequest({ kit: fitting, seed: request?.seed, rival: target?.rival, mode: target?.mode });
            }}>{t('Raise ', 'Усилить: ')}{AXIS[lang][axis]}{axis === preferAxis ? t(' · training focus', ' · цель тренировки') : ''}</button>)}
        </div>
      </div>;
  const presets = presetNamespace && <OwnedKitPresets key={JSON.stringify([presetNamespace, state.athlete.createdAtMs])}
        namespace={presetNamespace} state={state} allowOlderKitPreview={Boolean(matchday)}
        preview={sameTarget ? preview?.after : undefined}
        disabled={disabled || waiting || !sameTarget} ru={ru} t={t} review={fitting => {
          if (disabled || pending.current || waiting || !sameTarget) return;
          setPhase(undefined);
          setRequest({kit:fitting,rival:target?.rival,mode:target?.mode});
        }} />;
  const Frame = embedded ? 'section' : 'details';
  return (
    <Frame ref={outerDetails} className="x2-card" data-testid="wx-kit-fitting">
      {!embedded && <summary style={{ minHeight: 44 }}>{singleOwnedRacket ? t('Compare owned rackets', 'Сравнить свои ракетки')
        : singleMatchdaySlot ? t('Fit owned gear', 'Подобрать свою экипировку') : t('Fit a match kit', 'Подобрать комплект')}</summary>}
      <p className="x2-small">{embedded ? 'Preview gear. Apply to equip.' : singleOwnedRacket ? t('Compare with the worn racket without leaving Matchday.',
        'Сравните с надетой ракеткой, не выходя из подготовки к матчу.') : singleMatchdaySlot ? singleWorn
        ? t('Compare owned gear with the worn item. Apply it only if you want to use it.',
          'Сравните свою вещь с надетой. Применяйте только если хотите её использовать.')
        : t('Compare your owned gear with the starter slot. Nothing is equipped until you apply it.',
          'Сравните свою вещь со стартовой экипировкой. Она не изменится, пока вы не примените выбор.')
        : careerWorldPage() ? 'Tap things to try them together. Nothing changes until you apply.' : t('Try several owned swaps together. Nothing is equipped until you apply the kit.',
          'Сравните несколько своих вещей вместе. Комплект не изменится, пока вы его не примените.')}</p>
      {effect && !embedded && focusRow}
      <div className="x2-list">
        {courtNoir && <GearSlotPicker slots={ARCHIVE_SLOTS} picked={noirPickedSlot} testId="cn-fit-slot" itemPrefix="cn-fit-slot" onPick={setShownSlot} disabled={disabled||waiting||!sameTarget} previewed={sl=>Boolean(!saved&&request?.kit.changes[sl])}/>}
        {(courtNoir ? [{ slot: noirPickedSlot, models: noirSlotEntry?.models ?? [] }] : slots).map(({ slot, models }) => {
          const equipped = state.archive?.equipped[slot];
          if (careerWorldPage()) {
            const slotItems = [...(equipped ? [{ id: equipped, note: 'Worn' }] : []), ...models.filter(id => id !== equipped).map(id => ({ id, note:courtNoir?(!saved&&request?.kit.changes[slot]===id?'Previewed':'Owned'):undefined }))];
            return <div key={slot} className="cw-fit-slot">{!embedded && <h3>{SLOT[lang][slot]}</h3>}
              {slotItems.length > 0 ? <ItemPick label={SLOT[lang][slot]} testId={`wx-kit-fit-${slot}`} t={t} picked={(saved ? undefined : request?.kit.changes[slot]) ?? equipped} onPick={id => change(slot, id === equipped ? undefined : id)}
                disabled={disabled || waiting || Boolean(request && !preview && !saved) || !sameTarget || models.length === 0} showStatus={courtNoir} items={slotItems}
                first={embedded&&courtNoir&&!ru&&!equipped&&<div className="cn-fit-current" data-testid="cn-fit-starter-worn"><span className="cn-slot-icon"><KitIcon slot={slot}/></span><strong>Starter {SLOT[lang][slot].toLowerCase()}</strong><small>Worn</small></div>} />
              : <p className="x2-small cn-fit-empty-slot">Starter {SLOT[lang][slot].toLowerCase()} worn · no owned spare yet.</p>}
              {courtNoir && slotItems.length > 0 && models.length === 0 && <p className="x2-small cn-fit-empty-slot">No other owned {SLOT[lang][slot].toLowerCase()} to swap in yet.</p>}
            </div>;
          }
          return <label className="x2-small" key={slot}>
            {SLOT[lang][slot]}
            <select style={{ minHeight: 44, width: '100%' }}
              aria-label={SLOT[lang][slot]} data-testid={`wx-kit-fit-${slot}`}
              disabled={disabled || waiting || Boolean(request && !preview && !saved) || !sameTarget}
              value={saved ? '' : request?.kit.changes[slot] ?? ''} onChange={event => change(slot, models.find(id => id === event.currentTarget.value))}>
              <option value="">{equipped ? t('Keep: ', 'Оставить: ') + archiveModelName(t, equipped, true) : t('Keep starter', 'Оставить стартовое')}</option>
              {models.map(id => <option key={id} value={id}>{archiveModelName(t, id, true)}</option>)}
            </select>
          </label>;
        })}
      </div>
      {!effect && focusRow}
      {!embedded && presets}
      {preview && sameTarget && <div data-testid="wx-kit-fit-preview" className={effect && 'cw-fit-now'}>
        {effect ? effect(preview.after) : <OrdinaryKitComparison preview={preview} ru={ru} t={t} integerGear={(state.archive?.rarityPoolV1===4||(state.archive?.rarityPoolV1===5||(state.archive?.rarityPoolV1===6||state.archive?.rarityPoolV1===7)))} />}
        {sportingCompare && request && warmupKey ? <div className="sport-choice" data-testid="wx-kit-fit-practice">
          <div data-testid={matchedRead?.key===warmupKey?'wx-kit-matched-contact':undefined}><SportingKitCards fitting={request.kit} ru={ru} t={t} matched={matchedRead?.key===warmupKey?matchedRead.results:undefined}
            onTry={(kit,button)=>{if(pending.current)return;warmupOpener.current=button;setWarmupSession({key:warmupKey,kit});}}/></div>
          <button type="button" className="x2-btn is-small" data-testid="wx-kit-matched-auto"
            onClick={()=>setMatchedRead({key:warmupKey,results:compareSportingKitContacts(sportingCompare)})}>
            {(sportingCompare.worn.setup.manualServiceCareerV1===5||sportingCompare.worn.setup.manualServiceCareerV1===6)?t('Compare same rally in Auto','Сравнить тот же розыгрыш в Авто'):t('Compare same high ball in Auto','Сравнить тот же высокий мяч в Авто')}</button>
          {matchedRead?.key===warmupKey && <p className="sport-choice-note">
            {t('Actual first shot on the same feed, not a win forecast.','Фактический первый удар в одинаковой ситуации, не прогноз победы.')}</p>}
          <p className="sport-choice-note">{t('Try either setup without changing equipment or earning rewards. Apply only if you want to wear it.','Попробуйте оба варианта без смены экипировки и наград. Примените комплект, только если хотите его надеть.')}</p>
          <details className="sport-choice-detail"><summary>{t('Match attributes & contact details','Характеристики матча и детали удара')}</summary>
            {state.archive?.rarityPoolV1!==4&&(state.archive?.rarityPoolV1!==5&&(state.archive?.rarityPoolV1!==6&&state.archive?.rarityPoolV1!==7))&&<><p className="x2-small">{state.archive?.rarityOverlapV1===1 && preview.ordinary ? t('Base only · Quick and protected sets', 'Только база · быстрые и защищённые сеты') : t('Equipment bonuses: worn → proposed','Бонусы снаряжения: надето → примерка')}</p>
            <dl style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:4}} className="x2-small">
              {DELTA_AXES.map(axis=><div key={axis}><dt>{AXIS[lang][axis]}</dt><dd>{preview.before[axis]} → {preview.projected[axis]} · {signedGear(gearValue(preview.projected[axis]-preview.before[axis]))}</dd></div>)}
            </dl></>}
            <p className="x2-small">{sportingCompare.worn.setup.kitLawV1
              ? t('Starting court scale (max 20), after kit, opponent kit, talent lean and the current plan. Fresh conditions, not a win prediction.', 'Фактические стартовые характеристики матча с усилением вещей и бонусом комплекта.')
              : t('Actual starting match attributes, including item upgrades and outfit effects.', 'Фактические стартовые характеристики матча с усилением вещей и бонусом комплекта.')}</p>
            <dl data-testid="wx-kit-match-effective" className="x2-small" style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:4}}>
              {DELTA_AXES.map(axis=><div key={axis}><dt>{AXIS[lang][axis]}</dt><dd>
                {startingAxis(sportingCompare.worn.setup, axis)} → {startingAxis(sportingCompare.proposed.setup, axis)}
              </dd></div>)}
            </dl>
            {matchedRead?.key===warmupKey&&<p className="x2-small">{t('Same feed, full stamina, same athletes and plan.','Тот же мяч, полная выносливость, те же игроки и план.')}<br/>
              {(['worn','proposed'] as const).map(kit=><span key={kit}>{kit==='worn'?t('Worn','Надето'):t('Proposed','Примерка')}: {matchedRead.results[kit]?.preparation===undefined?t('no preparation measured','подготовка не измерена'):`${Math.round(matchedRead.results[kit]!.preparation!*100)}% ${t('prepared','подготовка')}`}<br/></span>)}</p>}
          </details>
          {liveWarmup && <OwnWarmupDialog loaded={liveWarmup} locale={lang} close={closeWarmup}
            notice={(warmupSession?.kit==='proposed'?t('Proposed kit.','Выбранный комплект.'):t('Worn kit.','Надетый комплект.'))+' '+
              ((liveWarmup.setup.manualServiceCareerV1===5||liveWarmup.setup.manualServiceCareerV1===6)?t('Same legal served rally, current earned ranks and techniques. No one-set boosts or rewards.','Тот же розыгрыш с подачи по правилам, ваши постоянные ранги и приёмы. Без разовой подготовки и наград.'):t('Same high-ball feed, current earned ranks and techniques. No one-set boosts or rewards.','Тот же высокий мяч, ваши постоянные ранги и приёмы. Без разовой подготовки и наград.'))}/>}
        </div> : <>
        {!effect && state.archive?.rarityPoolV1!==4&&(state.archive?.rarityPoolV1!==5&&(state.archive?.rarityPoolV1!==6&&state.archive?.rarityPoolV1!==7))&&<><p className="x2-small">{state.archive?.rarityOverlapV1===1 && preview.ordinary ? t('Base only · Quick and protected sets', 'Только база · быстрые и защищённые сеты') : t('Equipment bonuses: worn → proposed', 'Бонусы снаряжения: надето → примерка')}</p>
        <dl style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 4 }} className="x2-small">
          {DELTA_AXES.map(axis => <div key={axis}><dt>{AXIS[lang][axis]}</dt><dd>
            {preview.before[axis]} → {preview.projected[axis]} · {signedGear(gearValue(preview.projected[axis] - preview.before[axis]))}
          </dd></div>)}
        </dl></>}
        {warmupKey && <div data-testid="wx-kit-fit-practice">
          <p className="x2-small">{t('Try either kit on the same high-ball drill. No equipment changes or rewards.',
            'Попробуйте любой комплект в одной и той же тренировке высокого мяча. Без смены экипировки и наград.')}</p>
          {(['worn','proposed'] as const).map(kit => <button key={kit} type="button" className="x2-btn is-small is-quiet"
            style={{minHeight:44}} data-testid={'wx-kit-practice-' + kit}
            onClick={event => {
              if (pending.current) return;
              warmupOpener.current = event.currentTarget;
              setWarmupSession({key:warmupKey,kit});
            }}>{kit === 'worn' ? t('Try worn kit', 'Проверить надетый комплект') : t('Try proposed kit', 'Проверить выбранный комплект')}</button>)}
          {liveWarmup && <OwnWarmupDialog loaded={liveWarmup} locale={lang} close={closeWarmup}
            notice={(warmupSession?.kit === 'proposed' ? t('Proposed kit.', 'Выбранный комплект.')
              : t('Worn kit.', 'Надетый комплект.')) + ' ' +
              t('Same high-ball feed and permanent attributes. No techniques, one-set boosts or rewards.',
                'Тот же высокий мяч и постоянные характеристики. Без приёмов, разовой подготовки и наград.')} />}
        </div>}
        </>}
        <button type="button" className={effect ? 'x2-cta is-block' : 'x2-cta'} style={{ minHeight: 44 }}
          data-testid="wx-kit-fit-confirm" disabled={disabled || waiting} onClick={() => void save()}>
          {request?.destination === 'original' ? t('Equip original kit', 'Надеть исходный комплект')
            : request?.destination === 'alternate' ? t('Equip alternate kit', 'Надеть альтернативный комплект')
            : t('Apply this kit', 'Применить комплект')}
        </button>
        {effect && !waiting && <button type="button" className="x2-btn is-small is-quiet" data-testid="cw-fit-clear" onClick={clear}>{embedded&&courtNoir&&!ru?'Keep current kit':t('Clear', 'Сбросить')}</button>}
        {effectDetails?.(preview.after)}
      </div>}
      {request && <>
        {waiting && <p role="status">{t('Waiting for the saved kit…', 'Ждём сохранения комплекта…')}</p>}
        {saved && <p role="status" data-testid="wx-kit-fit-saved">{t('Kit equipped and saved.', 'Комплект надет и сохранён.')}</p>}
        {alternate && !disabled && <button type="button" className="x2-btn is-small is-quiet" style={{ minHeight: 44 }}
          data-testid="wx-kit-fit-review-swap" onClick={() => {
            if (pending.current) return;
            setPhase(undefined);
            setRequest({ kit: alternate.fitting, destination: alternate.destination, rival: target?.rival, mode: target?.mode });
          }}>{alternate.destination === 'original'
            ? effect ? t('Compare with the kit before', 'Сравнить с прежним комплектом') : t('Review original kit', 'Сравнить с исходным комплектом')
            : t('Review alternate kit', 'Сравнить с альтернативным комплектом')}</button>}
        {!waiting && !saved && (!preview || !sameTarget || phase === 'failed') &&
          <p role="status">{!preview || !sameTarget
            ? t('Your kit or matchup changed. Clear this fitting before trying again.',
              'Комплект или соперник изменился. Сбросьте примерку перед новой попыткой.')
            : t('The kit was not saved. Your worn kit has not changed.', 'Комплект не сохранён. Надетые вещи не изменились.')}</p>}
        {target && sameTarget && !disabled && !waiting && (saved || preview) &&
          <button type="button" className="x2-btn is-small is-quiet" style={{ minHeight: 44 }} data-testid="wx-kit-fit-setup"
            onClick={event => { if (!pending.current) target.open(event.detail === 0); }}>
            {saved ? t('Review setup vs ', 'Подготовка к матчу: ') : embedded&&courtNoir&&!ru?'Match setup · current kit vs ':effect ? t('Keep what I wear · vs ', 'Оставить надетое · против: ') : t('Keep worn kit; review setup vs ', 'Оставить комплект; подготовка к матчу: ')}{target.rival}
          </button>}
        {!waiting && !saved && !(effect && preview && sameTarget) && <button type="button" className="x2-btn is-small is-quiet" style={{ minHeight: 44 }}
          onClick={clear}>{t('Clear fitting', 'Сбросить примерку')}</button>}
      </>}
      {embedded && courtNoir && !ru && !(preview && sameTarget) && (
        <div className="cn-fit-apply-bar">
          <button type="button" className="x2-cta is-block" style={{ minHeight: 44 }}
            data-testid="wx-kit-fit-confirm" disabled>
            Apply this kit
          </button>
          <small className="x2-small">Select an owned spare to compare before applying.</small>
        </div>
      )}
      {embedded && focusRow && <details className="cn-library-more"><summary>Auto-fill by goal</summary>{focusRow}</details>}
      {embedded && presets}
    </Frame>
  );
}
