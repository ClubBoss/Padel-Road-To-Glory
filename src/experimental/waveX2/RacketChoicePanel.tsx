import { useState } from 'react';
import { BASE_RACKET_V1, CONTROL_RACKET_V1, type RacketChoiceV1, type RacketModelChoiceV1 } from '../bplus/racketChoiceV1';
import type { T } from './waveX2Model';

export function RacketChoicePanel({offer,disabled,choose,t}: {
  offer:RacketChoiceV1; disabled:boolean; choose(model:RacketModelChoiceV1):void; t:T;
}) {
  const [review,setReview] = useState<RacketModelChoiceV1>();
  const model = (id:RacketModelChoiceV1) => id === CONTROL_RACKET_V1
    ? t('Backyard Control racket','Ракетка Backyard Control')
    : t('Standard Backyard racket','Стандартная ракетка Backyard');
  return <section className="x2-card" aria-label={t('Your earned racket','Заработанная ракетка')} data-testid="wx-racket-choice">
    {offer.selected ? <>
      <h3>{model(offer.selected)}</h3>
      <p className="x2-small">{offer.selected === CONTROL_RACKET_V1
        ? t('When worn: trade 0.20 Power for 0.20 Control in ordinary Live. Quick and title play retain the standard stats.',
          'В экипировке: −0,20 силы, +0,20 контроля в обычных Live. В быстрых и титульных матчах характеристики стандартные.')
        : t('Standard stats kept.','Стандартные характеристики сохранены.')}</p>
    </> : <>
      <h3>{t('Choose your earned Backyard racket','Выберите заработанную ракетку Backyard')}</h3>
      <p className="x2-small">{t('One earned racket, one permanent choice. Control trades 0.20 Power for 0.20 Control in ordinary Live. No PP cost. Leave this panel to choose later.',
        'Одна заработанная ракетка, один постоянный выбор. Control меняет 0,20 силы на 0,20 контроля в обычных Live. Без затрат PP. Можно выбрать позже.')}</p>
      <div role="group" aria-label={t('Racket model','Модель ракетки')}>
        {([BASE_RACKET_V1,CONTROL_RACKET_V1] as const).map(id=><button type="button" key={id} className="x2-btn is-small"
          style={{minHeight:44}} disabled={disabled} aria-pressed={review===id} onClick={()=>setReview(id)}>{model(id)}</button>)}
      </div>
      {review && <div role="group" aria-label={t('Review this permanent choice','Подтвердить постоянный выбор')}>
        <button type="button" className="x2-btn is-small" style={{minHeight:44}} disabled={disabled}
          onClick={()=>choose(review)} data-testid="wx-racket-confirm">{t('Confirm','Подтвердить')} · {model(review)}</button>
        <button type="button" className="x2-btn is-small is-quiet" style={{minHeight:44}} disabled={disabled}
          onClick={()=>setReview(undefined)}>{t('Cancel review','Отменить выбор')}</button>
      </div>}
    </>}
  </section>;
}
