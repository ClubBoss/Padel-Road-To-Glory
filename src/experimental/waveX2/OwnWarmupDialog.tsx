import type { PartnerWarmupRole } from '../livePractice/partnerWarmup';
import { lazy, Suspense, useLayoutEffect, useRef } from 'react';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import type { LoadedSetup } from '../livePractice/careerSetup';

const LivePractice = lazy(() => import('../livePractice/LivePractice').then(module => ({default:module.LivePractice})));

export function OwnWarmupDialog({ loaded, locale, close, partnerRole }: {
  loaded: LoadedSetup; locale: 'en' | 'ru'; close: () => void; partnerRole?: PartnerWarmupRole;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const ru = locale === 'ru';
  useLayoutEffect(() => {
    const title = document.title;
    const language = document.documentElement.lang;
    dialog.current?.showModal();
    return () => { document.title = title; document.documentElement.lang = language; };
  }, []);
  return <dialog ref={dialog} className="matchday-own-warmup" data-testid="wx-own-warmup-dialog"
    aria-label={partnerRole ? ru ? 'Тренировка с Матео' : 'Practice with Mateo'
      : ru ? 'Разминка своим атлетом' : 'Warm up with your athlete'}
    onCancel={event => { event.preventDefault(); close(); }}>
    <Suspense fallback={<div className="matchday-own-warmup-loading">
      <p role="status">{ru ? 'Корт загружается…' : 'Loading practice court…'}</p>
      <button type="button" autoFocus onClick={close}>{ru ? 'К подготовке матча' : 'Back to Matchday'}</button>
    </div>}>
      <LivePractice disposable={{kind:'own-warmup',locale,loaded,partnerRole,physical:true,physicalScale:CONVERGENCE_SCALE,visualMode:'premium-v1',
        onBack:close,notice:partnerRole ? ru
          ? 'Тренировочная подача, не соперники матча. Без очков карьеры и наград.'
          : 'Practice serve, not your next opponents. No career credit or rewards.' : ru
          ? 'Удар над головой · ваши постоянные характеристики и экипировка. Тренировочная подача, не соперники матча. Без техник, разовой подготовки и наград.'
          : 'Overhead feed · your permanent attributes and worn kit. Practice players, not your next opponents. No techniques, one-set boosts or rewards.'}} />
    </Suspense>
  </dialog>;
}
