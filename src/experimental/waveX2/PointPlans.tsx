import { useId, useState } from 'react';
import { POINT_PLAN_COST, POINT_PLAN_IDS, pointPlanPreview, pointPlanReviewKey, type PointPlanId } from '../../lib/legacies/pointPlans';
import type { RpgState } from '../../lib/legacies/progression';
import type { CandidateAction } from '../liveSettlement/candidateCareer';
import type { T } from './waveX2Model';

export function PointPlans({ rpg, createdAtMs, matchSeq, act, t }: {
  rpg: RpgState; createdAtMs: number; matchSeq: number; act: (action: CandidateAction) => void; t: T;
}) {
  const field = useId();
  const reviewed = pointPlanReviewKey(rpg, createdAtMs, matchSeq);
  const [pick, setPick] = useState<{ id: PointPlanId; reviewed: string }>();
  const choice = pick?.reviewed === reviewed ? pick.id : undefined;
  const preview = choice && pointPlanPreview(rpg, choice);
  const names = {
    power: t('Power focus', 'Упор на силу'),
    mixed: t('Power & movement', 'Сила и движение'),
    agility: t('Movement focus', 'Упор на движение'),
  };
  return <details className="legacy-athlete-help" data-testid="athlete-point-plans">
    <summary style={{ minHeight: 44 }}>{t('Compare two-point plans', 'Сравнить планы на два очка')}</summary>
    <p>{t('Power adds pace to harder Live shots. Agility helps you move to the ball. The mixed plan adds some of both.',
      'Сила добавляет скорость сильным ударам в Live. Ловкость помогает двигаться к мячу. Смешанный план развивает обе стороны.')}</p>
    <fieldset>
      <legend>{t('Permanent development · same cost', 'Постоянное развитие · одинаковая цена')}</legend>
      {POINT_PLAN_IDS.map(id => {
        const quote = pointPlanPreview(rpg,id);
        if (!quote) return null;
        return <label key={id} style={{display:'flex', alignItems:'center', gap:8, minHeight:44}}>
          <input type="radio" name={field} value={id} checked={choice === id}
            onChange={() => setPick({id, reviewed})} />
          <span>{names[id]} · {t('Power','Сила')} {quote.ranks.power} · {t('Agility','Ловкость')} {quote.ranks.agility}</span>
        </label>;
      })}
    </fieldset>
    <small>{t('These are development ranks, not total stats. Gear, techniques and Quick results do not change.',
      'Это ранги развития, а не общие характеристики. Экипировка, техники и результаты быстрых сетов не меняются.')}</small>
    {choice && preview && <div className="legacy-point-actions">
      <small role="status">{t(`${preview.remaining} left · cannot undo`, `Останется ${preview.remaining} · отменить нельзя`)}</small>
      <button type="button" className="x2-btn is-small" style={{minHeight:44}} data-testid="athlete-point-plan-apply"
        onClick={() => {
          setPick(undefined);
          act({type:'apply-point-plan', id:choice, cost:POINT_PLAN_COST, reviewed});
        }}>{t(`Invest 2 points: ${names[choice]}`, `Вложить 2 очка: ${names[choice]}`)}</button>
      <button type="button" className="x2-btn is-small" style={{minHeight:44}} onClick={() => setPick(undefined)}>
        {t('Keep points','Сохранить очки')}
      </button>
    </div>}
  </details>;
}
