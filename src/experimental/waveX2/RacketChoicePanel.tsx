import { useEffect, useRef, useState } from 'react';
import { CONTROL_RACKET_V1, POWER_RACKET_V1, racketModelsV1, type RacketChoiceV1, type RacketModelChoiceV1 } from '../bplus/racketChoiceV1';
import type { T } from './waveX2Model';
import { OwnWarmupDialog } from './OwnWarmupDialog';
import type { LoadedSetup } from '../livePractice/careerSetup';
import { racketDepthCopy } from './racketDepthCopy';

export function RacketChoicePanel({offer,disabled,choose,t,integrated=false,ru=false,trial}: {
  offer:RacketChoiceV1; disabled:boolean; choose(model:RacketModelChoiceV1):void; t:T; integrated?:boolean; ru?:boolean;
  trial?:{scope:string;load(model:RacketModelChoiceV1):LoadedSetup|undefined};
}) {
  const [review,setReview] = useState<RacketModelChoiceV1>();
  const [practice,setPractice] = useState<{scope:string;feed:'overhead'|'glass';loaded:LoadedSetup}>();
  const opener = useRef<HTMLButtonElement|null>(null);
  const deeper = offer.version === 2;
  const trialSetup = !disabled && deeper && integrated && !offer.selected && review && trial?.load(review);
  const activePractice = trialSetup && practice && trial?.scope===practice.scope ? practice : undefined;
  useEffect(()=>{
    if (practice && !activePractice) setPractice(undefined);
  },[practice,activePractice]);
  const closePractice=()=>{
    setPractice(undefined);
    requestAnimationFrame(()=>opener.current?.focus({preventScroll:true}));
  };
  if (deeper && !integrated) return null;
  const model = (id:RacketModelChoiceV1) => racketDepthCopy(id,t)?.name ?? (id === CONTROL_RACKET_V1
    ? t('Backyard Control racket','Ракетка Backyard Control')
    : id === POWER_RACKET_V1 ? t('Backyard Power racket','Ракетка Backyard Power')
    : t('Standard Backyard racket','Стандартная ракетка Backyard'));
  const effect = (id:RacketModelChoiceV1) => {
    const depth = racketDepthCopy(id,t);
    if (depth) return t(`When worn in ordinary Live: ${depth.trade}. ${depth.use} Quick and title sets keep the standard stats.`,
      `В обычном Live с этой ракеткой: ${depth.trade}. ${depth.use} В быстрых и титульных сетах характеристики стандартные.`);
    return id === CONTROL_RACKET_V1
    ? t('When worn: trade 0.20 Power for 0.20 Control in ordinary Live. Quick and title play retain the standard stats.',
      'В экипировке: −0,20 силы, +0,20 контроля в обычных Live. В быстрых и титульных матчах характеристики стандартные.')
    : id === POWER_RACKET_V1 ? t('When worn: trade 0.20 Control for 0.20 Power in ordinary Live. Quick and title play retain the standard stats.',
      'В экипировке: −0,20 контроля, +0,20 силы в обычных Live. В быстрых и титульных матчах характеристики стандартные.')
    : t('Standard stats kept.','Стандартные характеристики сохранены.');
  };
  return <section className="x2-card" aria-label={t('Your earned racket','Заработанная ракетка')} data-testid="wx-racket-choice">
    {offer.selected ? <>
      <h3>{model(offer.selected)}</h3>
      <p className="x2-small">{effect(offer.selected)}</p>
    </> : <>
      <h3>{t('Choose your earned Backyard racket','Выберите заработанную ракетку Backyard')}</h3>
      <p className="x2-small">{deeper
        ? t('Drive: more pace on prepared overheads. Precision: tighter placement after the glass. One permanent choice, same total stats, no PP. You can choose later.',
          'Drive: быстрее мяч при подготовленном ударе над головой. Precision: точнее возврат после стекла. Один постоянный выбор, сумма характеристик та же, без затрат PP. Можно выбрать позже.')
        : integrated
        ? t('One earned racket, one permanent choice, same total stats. Control trades 0.20 Power for 0.20 Control, Power the reverse, in ordinary Live. No PP cost. Leave this panel to choose later.',
          'Одна заработанная ракетка, один постоянный выбор, сумма характеристик та же. Control меняет 0,20 силы на 0,20 контроля, Power наоборот, в обычных Live. Без затрат PP. Можно выбрать позже.')
        : t('One earned racket, one permanent choice. Control trades 0.20 Power for 0.20 Control in ordinary Live. No PP cost. Leave this panel to choose later.',
          'Одна заработанная ракетка, один постоянный выбор. Control меняет 0,20 силы на 0,20 контроля в обычных Live. Без затрат PP. Можно выбрать позже.')}</p>
      <div role="group" aria-label={t('Racket model','Модель ракетки')}>
        {racketModelsV1(integrated,offer.version).map(id=><button type="button" key={id} className="x2-btn is-small"
          style={{minHeight:44}} disabled={disabled} aria-pressed={review===id} onClick={()=>setReview(id)}>{model(id)}</button>)}
      </div>
      {review && <div role="group" aria-label={t('Review this permanent choice','Подтвердить постоянный выбор')}>
        {deeper && <p className="x2-small">{effect(review)}</p>}
        {trialSetup && trial && <div data-testid="wx-racket-trial">
          <p className="x2-small">{t('Try either drill on the same ball with Drive or Precision. Practice does not choose the racket.',
            'Попробуйте Drive или Precision на одном и том же мяче. Тренировка не подтверждает выбор ракетки.')}</p>
          {(['overhead','glass'] as const).map(feed=><button key={feed} type="button" className="x2-btn is-small is-quiet"
            style={{minHeight:44}} data-testid={'wx-racket-try-'+feed} disabled={Boolean(activePractice)}
            onClick={event=>{
              if (disabled || offer.selected || activePractice) return;
              const loaded=trial.load(review);
              if (!loaded) return;
              opener.current=event.currentTarget;
              setPractice({scope:trial.scope,feed,loaded});
            }}>{feed==='overhead' ? t('Try overhead','Попробовать верхний удар') : t('Try back-glass','Попробовать возврат от стекла')}</button>)}
          {activePractice && <OwnWarmupDialog loaded={activePractice.loaded} locale={ru?'ru':'en'} close={closePractice}
            {...(activePractice.feed==='glass' ? {contactDrill:'glass' as const} : {})} returnTo="racket-choice"
            notice={model(review)+' · '+t('Trial on a standard feed. No selection, equipment changes, or rewards.',
              'Проба на стандартном мяче. Без выбора модели, смены экипировки или наград.')}/>}
        </div>}
        <button type="button" className="x2-btn is-small" style={{minHeight:44}} disabled={disabled || Boolean(activePractice)}
          onClick={()=>{ if (!disabled && !activePractice) choose(review); }} data-testid="wx-racket-confirm">{t('Confirm','Подтвердить')} · {model(review)}</button>
        <button type="button" className="x2-btn is-small is-quiet" style={{minHeight:44}} disabled={disabled}
          onClick={()=>setReview(undefined)}>{t('Cancel review','Отменить выбор')}</button>
      </div>}
    </>}
  </section>;
}
