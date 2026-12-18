import { useId, useState } from 'react';
import { buildPointPlan, CONTROL_POINT_PLAN, POINT_PLAN_COST, POINT_PLAN_IDS, pointPlanPreview, pointPlanReviewKey, type PointPlanId } from '../../lib/legacies/pointPlans';
import { availableSp, permanentRank, type RpgState } from '../../lib/legacies/progression';
import type { CandidateAction } from '../liveSettlement/candidateCareer';
import type { T } from './waveX2Model';

export type ControlPlanReview = { key: string; rival: string; open: (keyboard: boolean) => void };

export function PointPlans({ rpg, createdAtMs, matchSeq, act, t, controlPlan, hidden = false }: {
  controlPlan?: ControlPlanReview; hidden?: boolean; rpg: RpgState; createdAtMs: number; matchSeq: number; act: (action: CandidateAction) => void; t: T;
}) {
  const field = useId();
  const reviewed = pointPlanReviewKey(rpg, createdAtMs, matchSeq);
  const [pick, setPick] = useState<{ id: PointPlanId; reviewed: string; target?: string }>();
  const [onCommit, setOnCommit] = useState<{ after: string; target: string }>();
  const canOfferControl = Boolean(controlPlan && buildPointPlan(rpg, CONTROL_POINT_PLAN));
  const reviewReady = controlPlan && onCommit?.target === controlPlan.key && onCommit.after === reviewed;
  const ids: readonly PointPlanId[] = canOfferControl ? [...POINT_PLAN_IDS, CONTROL_POINT_PLAN] : POINT_PLAN_IDS;
  const choice = pick?.reviewed === reviewed && ids.includes(pick.id) &&
    (pick.id !== CONTROL_POINT_PLAN || pick.target === controlPlan?.key) ? pick.id : undefined;
  const preview = choice && pointPlanPreview(rpg, choice);
  const names = {
    power: t('Power focus', 'Упор на силу'),
    mixed: t('Power & movement', 'Сила и движение'),
    agility: t('Movement focus', 'Упор на движение'),
    [CONTROL_POINT_PLAN]: t('Control & movement', 'Контроль и движение'),
  };
  // Keep an in-flight review in this mounted child while the authoritative
  // write locks controls; show no actions until the exact result is observed.
  if (hidden || (availableSp(rpg) < POINT_PLAN_COST && !reviewReady)) return null;
  return <details open={reviewReady || undefined} className="legacy-athlete-help" data-testid="athlete-point-plans">
    <summary style={{ minHeight: 44 }}>{t('Compare two-point plans', 'Сравнить планы на два очка')}</summary>
    {reviewReady && <button type="button" className="x2-btn is-small" style={{minHeight:44}} data-testid="point-plan-review-soft-angle"
      onClick={event => controlPlan.open(event.detail === 0)}>
      {t(`Review Soft Angle before ${controlPlan.rival}`, `Мягкий угол перед матчем с ${controlPlan.rival}`)}
    </button>}
    {availableSp(rpg) >= POINT_PLAN_COST && <><p>{t('Power adds pace to harder Live shots. Agility helps you move to the ball. The mixed plan adds some of both.',
      'Сила добавляет скорость сильным ударам в Live. Ловкость помогает двигаться к мячу. Смешанный план развивает обе стороны.')}</p>
    <fieldset>
      <legend>{t('Permanent development · same cost', 'Постоянное развитие · одинаковая цена')}</legend>
      {ids.map(id => {
        const quote = pointPlanPreview(rpg,id);
        if (!quote) return null;
        return <label key={id} style={{display:'flex', alignItems:'center', gap:8, minHeight:44}}>
          <input type="radio" name={field} value={id} checked={choice === id}
            onChange={() => setPick({id, reviewed, target:controlPlan?.key})} />
          <span>{names[id]} · {t('Power','Сила')} {quote.ranks.power} · {t('Agility','Ловкость')} {quote.ranks.agility}
            {canOfferControl && <> · {t('Control', 'Контроль')} {permanentRank(rpg, 'control') + Number(id === CONTROL_POINT_PLAN)}</>}
            {id === CONTROL_POINT_PLAN && <small style={{display:'block'}}>
              {t('Opens free learning for Soft Angle; equipping still uses a reserved point.',
                'Открывает бесплатное изучение «Мягкого угла»; для оснащения нужно оставшееся очко.')}
            </small>}</span>
        </label>;
      })}
    </fieldset>
    <small>{t('These are development ranks, not total stats. Gear and Quick results do not change; techniques are never learned or equipped here.',
      'Это ранги развития, а не общие характеристики. Экипировка и быстрые сеты не меняются; техники здесь не изучаются и не оснащаются.')}</small>
    {choice && preview && <div className="legacy-point-actions">
      <small role="status">{t(`${preview.remaining} left · cannot undo`, `Останется ${preview.remaining} · отменить нельзя`)}</small>
      <button type="button" className="x2-btn is-small" style={{minHeight:44}} data-testid="athlete-point-plan-apply"
        onClick={() => {
          const after = choice === CONTROL_POINT_PLAN ? buildPointPlan(rpg, choice) : null;
          setOnCommit(after && controlPlan ? {after:pointPlanReviewKey(after, createdAtMs, matchSeq),target:controlPlan.key} : undefined);
          setPick(undefined);
          act({type:'apply-point-plan', id:choice, cost:POINT_PLAN_COST, reviewed});
        }}>{t(`Invest 2 points: ${names[choice]}`, `Вложить 2 очка: ${names[choice]}`)}</button>
      <button type="button" className="x2-btn is-small" style={{minHeight:44}} onClick={() => setPick(undefined)}>
        {t('Keep points','Сохранить очки')}
      </button>
    </div>}</>}
  </details>;
}
