import './sportChoiceCards.css';
import { partnerPortrait } from './PlaytestKit';
import { useRef, useState } from 'react';
import { mapNativeArchiveToEquipmentLoadout } from '../integratedMatch/contract';
import type { LoadedSetup } from '../livePractice/careerSetup';
import { OwnWarmupDialog } from './OwnWarmupDialog';
import type { RpgState } from '../../lib/legacies/progression';
import type { MatchPlan } from '../../core/match/rallyTrace';
import type { CourtSide } from '../../core/types';
import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { careerPartnerEligible } from '../v10d/career';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { deltaFrontier, lockDeltaTactic, prepareDeltaMatch, postCrownOrdinaryLivePair, switchDeltaPartner, type DeltaState } from '../w19/deltaEngine';
import { preparedLiveSetup } from '../liveSettlement/deltaAdapter';
import { INTEGRATED_RPG_V5 } from '../livePractice/heroMasteryV1';
import { d23RivalPolicyForOrdinaryLive } from '../livePractice/d23RivalAdapter';
import { CONVERGENCE_SCALE, executionForSetup, setupBuilds, validStaminaCareerSetup, type SportingSetup } from '../livePractice/sportingSetup';
import { PracticePoint, RACKET_D23_STAMINA_TECHNIQUES, RACKET_D23_STAMINA_A633_TECHNIQUES_V2, RACKET_D23_STAMINA_A633_TECHNIQUES } from '../livePractice/simulation';
import { fullStamina } from '../livePractice/unifiedStamina';
import { partnerWarmupReturn, partnerWarmupServe, type PartnerWarmupRole } from '../livePractice/partnerWarmup';
import type { PreparationTarget } from './rematchPreparation';
import type { T } from './waveX2Model';

export type PartnerComparisonContext={state:DeltaState;rpg:RpgState;target:PreparationTarget;plan:MatchPlan;side?:CourtSide;a633:boolean|2;postCrownLive:boolean};

/** No trial invitation or selection is performed here. Alternative must already be legally selectable.
 * Freeze both ordinary projected setups through existing reducers and the same authoritative adapter. */
export function partnerComparisonSetups(ctx:PartnerComparisonContext,id:string):readonly [SportingSetup,SportingSetup]|undefined {
  const {state,rpg,target,plan,side,a633,postCrownLive}=ctx;
  if(!state.cleared || state.draft || state.trialPartner || state.tour?.active || state.sportResearch || state.training ||
    state.development?.home || state.development?.coach || !state.world?.functional || state.athlete.economy.ledgerVersion!==2 ||
    !state.archive || state.archive.equipmentMastery!==1 || rpg.athleteDevelopmentV1!==3 || rpg.sets!==state.matchSeq ||
    target.career!==state.athlete.createdAtMs || target.seq!==state.matchSeq || target.frontier!==state.cleared ||
    target.champion || target.development!=='live' || !deltaFrontier(state).ordinaryRivals.some(r=>r.name===target.rival) ||
    (state.cleared>=FRONTIERS.length && (!postCrownLive || !postCrownOrdinaryLivePair(state,target.rival))) ||
    id===state.athlete.selectedPartnerId || !Object.hasOwn(PARTNERS_CATALOG,id) || !careerPartnerEligible(state,id)) return;
  const alternative=switchDeltaPartner(state,id);
  if(alternative===state || alternative.athlete.selectedPartnerId!==id) return;
  function frozen(s:DeltaState) {
    const stable={...s,preparedAxis:undefined};
    const locked=lockDeltaTactic(prepareDeltaMatch(stable,false,plan,undefined,false,target.rival),plan);
    if(!locked.draft)return;
    const policy=d23RivalPolicyForOrdinaryLive(locked.draft,true);
    if(!policy)return;
    const setup=preparedLiveSetup({...locked,draft:{...locked.draft,heroMasteryV1:INTEGRATED_RPG_V5,opponentPolicyV1:policy,
      staminaCareerV1:1 as const,...(a633?{a633CareerV1:a633===2?2 as const:1 as const}:{}),...(side?{courtSideV1:side}:{})}},rpg);
    if(!setup || setup.unifiedAlphaV1!==1 || !validStaminaCareerSetup(setup,CONVERGENCE_SCALE) ||
      executionForSetup(setup,CONVERGENCE_SCALE)!==(a633===2?RACKET_D23_STAMINA_A633_TECHNIQUES_V2:a633?RACKET_D23_STAMINA_A633_TECHNIQUES:RACKET_D23_STAMINA_TECHNIQUES))return;
    return setup;
  }
  const current=frozen(state),other=frozen(alternative);
  if(current && other && current.rivalName===other.rivalName && current.seed===other.seed)return [current,other];
}

/** Play the same real selectable pair in disposable A633 practice. No ordinary
 * reservation, signing, equipment, career or reward operation is exposed. */
export function partnerComparisonPractice(ctx:PartnerComparisonContext,id:string,which:0|1,role:PartnerWarmupRole) {
  if (!ctx.a633 || !ctx.state.archive || (role!=='cover' && role!=='return')) return;
  const setups=partnerComparisonSetups(ctx,id);
  if(!setups)return;
  const setup=setups[which];
  if(!setup || executionForSetup(setup,CONVERGENCE_SCALE)!==(ctx.a633===2?RACKET_D23_STAMINA_A633_TECHNIQUES_V2:RACKET_D23_STAMINA_A633_TECHNIQUES))return;
  const loaded:LoadedSetup & {sportingWarmupRole:PartnerWarmupRole}={setup,builds:setupBuilds(setup,CONVERGENCE_SCALE),
    equipment:mapNativeArchiveToEquipmentLoadout(ctx.state.archive.equipped),source:'career',sportingWarmup:true,sportingWarmupRole:role};
  return loaded;
}

/** Exactly two predeclared equal-context practice feeds per partner, no seed search, no recorder or settlement. */
export function observedPartnerComparison(setups:readonly [SportingSetup,SportingSetup]) {
  return setups.map(setup=>({partner:setup.athletes[1].name,roleSamples:(['cover','return'] as const).map(role=>{
    const kernel=executionForSetup(setup,CONVERGENCE_SCALE);
    const p=new PracticePoint('serve',16,setup.styles,setupBuilds(setup,CONVERGENCE_SCALE),'near',partnerWarmupServe(role,setup.courtSideV1),
      kernel,undefined,setup.opponentPolicyV1,fullStamina());
    // The same fixed first service segment exposes repositioning; do not
    // compare a different-duration whole rally as if it were movement speed.
    let servedAt:number|undefined,start:{x:number;z:number}|undefined,at45:{x:number;z:number}|undefined;
    while(!p.result && p.tick<1200){
      p.step(null);
      const partner=p.athletes[1]!;
      if(servedAt===undefined && p.events.some(e=>e.kind==='serve')) {servedAt=p.tick;start={x:partner.x,z:partner.z};}
      if(servedAt!==undefined && p.tick===servedAt+45)at45={x:partner.x,z:partner.z};
    }
    const partnerContacts=p.events.filter(e=>e.kind==='stroke'&&e.actor==='mateo'&&e.incoming>0);
    const contact=p.events.find(e=>e.kind==='stroke'&&e.actor==='mateo'&&e.incoming>0);
    return {role,returnedBy:partnerWarmupReturn(p.events),contacts:partnerContacts.length,
      firstSpeed:contact?.kind==='stroke'?contact.speed:undefined, firstTick:contact?.tick,
      travel45:at45&&start?Math.hypot(at45.x-start.x,at45.z-start.z):undefined, complete:Boolean(p.result)};
  })}));
}

function returnLabel(r:ReturnType<typeof observedPartnerComparison>[number]['roleSamples'][number],t:T) {
  return !r.complete?t('Sample incomplete','Пример не завершён'):r.returnedBy==='mateo'?t('Partner returned','Ответил напарник'):
    r.returnedBy==='alex'?t('You returned','Ответили вы'):t('No verified return','Нет подтверждённого приёма');
}
export function PartnerChoiceCards({setups,observed,t,onTry}:{setups:readonly [SportingSetup,SportingSetup];observed?:ReturnType<typeof observedPartnerComparison>;t:T;onTry?:(which:0|1,role:PartnerWarmupRole,button:HTMLButtonElement)=>void}) {
  return <div className="sport-choice-grid" data-testid="partner-choice-cards">
    {setups.map((setup,index)=>{
      const sample=observed?.[index];
      const id=setup.partnerId;
      return <article className="sport-choice-card" data-choice={index===0?'worn':'proposed'} key={id} data-partner={id}>
        {id&&<img className="sport-choice-portrait" src={partnerPortrait(id,true)} alt="" decoding="async"/>}
        <h4>{setup.athletes[1].name}</h4>
        <span className="sport-choice-tag">{index===0?t('Current partner','Текущий напарник'):t('Alternative','Альтернатива')}</span>
        {onTry && (['cover','return'] as const).map(role=><button type="button" key={role} className="x2-btn is-quiet"
          data-testid={`partner-try-${index}-${role}`} onClick={e=>onTry(index===0?0:1,role,e.currentTarget)}>
          {role==='cover'?t('Partner receives','Принимает напарник'):t('You receive','Принимаете вы')}</button>)}
        {sample?.roleSamples.map(r=><p key={r.role} className="sport-choice-measured">
          <span>{r.role==='cover'?t('Partner receives','Принимает напарник'):t('You receive','Принимаете вы')}</span><br/>
          <b>{returnLabel(r,t)}</b>{r.firstSpeed!==undefined&&<><br/>{r.firstSpeed.toFixed(1)} {t('m/s','м/с')}</>}
        </p>)}
      </article>;
    })}
  </div>;
}

export function PartnerCourtComparison({context,id,t}:{context:PartnerComparisonContext;id:string;t:T}) {
  const [observed,setObserved]=useState<ReturnType<typeof observedPartnerComparison>>();
  const [practice,setPractice]=useState<{which:0|1;role:PartnerWarmupRole}>();
  const opener=useRef<HTMLButtonElement|null>(null);
  const setups=partnerComparisonSetups(context,id);
  const trial=practice?partnerComparisonPractice(context,id,practice.which,practice.role):undefined;
  if(!setups)return null;
  const close=()=>{
    setPractice(undefined);
    requestAnimationFrame(()=>opener.current?.focus({preventScroll:true}));
  };
  return <div data-testid="partner-court-comparison" className="sport-choice x2-small">
    {context.a633 && <p className="sport-choice-note">{t('Try either partner on court before choosing. Same actual rival, current kit and plan; no signing or reward.','Проверьте обоих напарников на корте перед выбором. Те же соперники, комплект и план; без контракта и наград.')}</p>}
    <PartnerChoiceCards setups={setups} observed={observed} t={t}
      onTry={context.a633?(which,role,button)=>{if(partnerComparisonPractice(context,id,which,role)){opener.current=button;setPractice({which,role});}}:undefined}/>
    {trial && practice && <OwnWarmupDialog loaded={trial} locale={t('en','ru')==='ru'?'ru':'en'} close={close} returnTo="partner-choice"
      notice={practice.role==='cover'?t(`${trial.setup.athletes[1].name} receives; cover the court. No career credit or rewards.`,`${trial.setup.athletes[1].name} принимает; страхуйте корт. Без прогресса и наград.`)
        :t(`You receive; ${trial.setup.athletes[1].name} covers. No career credit or rewards.`,`Вы принимаете; ${trial.setup.athletes[1].name} страхует. Без прогресса и наград.`)}/>}
    {!observed ? <button type="button" className="x2-btn is-small is-quiet" onClick={()=>setObserved(observedPartnerComparison(setups))}>
      {t('Compare two court situations','Сравнить два розыгрыша')}</button> : <>
      <p className="sport-choice-note">{t('Same rival, plan, side and two practice serves. No win forecast.','Те же соперники, план, сторона и две пробные подачи. Не прогноз победы.')}</p>
      <details className="sport-choice-detail"><summary>{t('Court observation details','Детали наблюдения на корте')}</summary>
        {observed.map(sample=><div key={sample.partner}><b>{sample.partner}</b>
          {sample.roleSamples.map(r=><p key={r.role}>{r.role==='cover'?t('Partner receives','Принимает напарник'):t('You receive','Принимаете вы')}: {' '}
            {returnLabel(r,t)} · {t('partner contacts','удары напарника')}: {r.contacts}
            {r.firstSpeed!==undefined?` · ${t('first shot','первый удар')}: ${r.firstSpeed.toFixed(1)} ${t('m/s','м/с')}`:''}
            {r.travel45!==undefined?` · ${t('partner displacement 0.75s after serve','смещение напарника через 0,75 с после подачи')}: ${r.travel45.toFixed(2)} ${t('m','м')}`:''}</p>)}
        </div>)}
      </details>
      <p className="sport-choice-note">{t('Keep your current partner or use Pair up to switch. No automatic changes.','Оставьте текущего напарника или нажмите «Выбрать». Автоматической смены нет.')}</p>
    </>}
  </div>;
}
