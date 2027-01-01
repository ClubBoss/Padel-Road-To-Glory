import { isNetRushWarmup } from '../livePractice/netRushWarmup';
import { partnerWarmupName, type PartnerWarmupRole } from '../livePractice/partnerWarmup';
import { piece } from './piece';
import { Suspense, useLayoutEffect, useRef } from 'react';
import { isRacketModelV2 } from '../bplus/racketChoiceV1';
import { CONVERGENCE_SCALE, PHYSICAL_COORDINATION_SCALE, validLiveRacketVariantSetup } from '../livePractice/sportingSetup';
import type { ScenarioLearning } from '../livePractice/practiceScenarioGate';
import type { LoadedSetup } from '../livePractice/careerSetup';

const LivePractice = piece(() => import('../livePractice/LivePractice').then(module => ({default:module.LivePractice})));

export function OwnWarmupDialog({ loaded, locale, close, partnerRole, contactDrill, cancel, notice, returnTo, onShotStar, shotStar, shotPlay, scenarioLearning }: {
  scenarioLearning?: ScenarioLearning;
  loaded: LoadedSetup; locale: 'en' | 'ru'; close: () => void; onShotStar?: () => void; shotStar?: boolean; shotPlay?:{rival:string;start:()=>void}; cancel?: () => void; notice?: string; returnTo?: 'racket-choice' | 'partner-choice';
} & ({partnerRole?: PartnerWarmupRole; contactDrill?: never} | {partnerRole?: never; contactDrill: 'glass' | 'volley' | 'lob' | 'smash'})) {
  const dialog = useRef<HTMLDialogElement>(null);
  const ru = locale === 'ru';
  const tuned = isRacketModelV2(loaded.setup.racketVariantV1) &&
    validLiveRacketVariantSetup(loaded.setup,CONVERGENCE_SCALE);
  const netRush = isNetRushWarmup(loaded,contactDrill);
  const partnerName=partnerWarmupName(loaded.setup.partnerId,ru);
  // The court binds onBack once when mounted; forward it to the latest guard.
  const onBack = useRef(close);
  const playRef=useRef(shotPlay);
  const playOnce=useRef(false);
  useLayoutEffect(()=>{playRef.current=shotPlay;},[shotPlay]);
  useLayoutEffect(() => { onBack.current = close; }, [close]);
  useLayoutEffect(() => {
    const title = document.title;
    const language = document.documentElement.lang;
    dialog.current?.showModal();
    return () => { document.title = title; document.documentElement.lang = language; };
  }, []);
  return <dialog ref={dialog} className="matchday-own-warmup" data-testid="wx-own-warmup-dialog"
    data-trial-racket={returnTo==='racket-choice' && tuned ? loaded.setup.racketVariantV1 : undefined}
    aria-label={loaded.freeRally ? 'Practice rally' : returnTo==='partner-choice' ? (ru ? 'Проба напарника' : 'Try partner') : loaded.sportingWarmup ? (ru?'Тренировка с текущей сборкой':'Practice with your current build') : returnTo==='racket-choice' ? (ru ? 'Проба ракетки' : 'Try racket') : netRush ? (ru ? 'Тренировка атаки у сетки' : 'Net Rush practice') : contactDrill && !tuned ? ru ? 'Тренировка по эпизоду' : 'Practice after review'
      : partnerRole ? ru ? `Тренировка в паре: ${partnerName}` : `Practice with ${partnerName}`
      : ru ? 'Разминка своим атлетом' : 'Warm up with your athlete'}
    onCancel={event => { event.preventDefault(); (cancel ?? close)(); }}>
    <Suspense fallback={<div className="matchday-own-warmup-loading">
      <p role="status">{ru ? 'Корт загружается…' : 'Loading practice court…'}</p>
      <button type="button" autoFocus onClick={close}>{returnTo==='racket-choice' ? ru ? 'К выбору ракетки' : 'Back to racket choice' : returnTo==='partner-choice' ? ru?'К выбору напарника':'Back to partner choice' : ru ? 'К подготовке матча' : 'Back to Matchday'}</button>
    </div>}>
      <LivePractice disposable={{kind:'own-warmup',locale,loaded,scenarioLearning,...(onShotStar ? {onShotStar, shotStar} : {}),...(shotPlay?{shotPlay:{rival:shotPlay.rival,start:()=>{if(playOnce.current||!playRef.current)return;playOnce.current=true;dialog.current?.close();playRef.current.start();}}}:{}),...(contactDrill ? {contactDrill} : {partnerRole}),physical:true,physicalScale:contactDrill && !tuned && !netRush ? PHYSICAL_COORDINATION_SCALE : CONVERGENCE_SCALE,visualMode:'premium-v1',
        onBack:()=>onBack.current(),returnTo,notice:notice ?? (contactDrill ? ru
          ? 'Стандартная подача мяча и тренировочный атлет. Это не повтор очка. Без наград.'
          : 'Standard feed and practice athlete. This is not a replay. No rewards.' : partnerRole ? ru
          ? 'Тренировочная подача, не соперники матча. Без очков карьеры и наград.'
          : 'Practice serve, not your next opponents. No career credit or rewards.' : ru
          ? 'Удар над головой · ваши постоянные характеристики и экипировка. Тренировочная подача, не соперники матча. Без техник, разовой подготовки и наград.'
          : 'Overhead feed · your permanent attributes and worn kit. Practice players, not your next opponents. No techniques, one-set boosts or rewards.')}} />
    </Suspense>
  </dialog>;
}
