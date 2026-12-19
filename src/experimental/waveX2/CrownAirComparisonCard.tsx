import { useState } from 'react';
import { PLAN_LABELS } from './LivingPlans';
import { readMatchRecipes, sameRecipe } from './careerBuild';
import type { CrownAirComparison, transferCrownAirComparison } from './crownAirComparison';
import type { T } from './waveX2Model';

type Transfer=NonNullable<ReturnType<typeof transferCrownAirComparison>>;

function CrownAirTransfer({transfer,apply,disabled,ru,t}: {
  transfer:Transfer; apply:(slot:'A'|'B',keyboard:boolean)=>Promise<boolean>; disabled:boolean; ru:boolean;t:T;
}) {
  const [failed,setFailed]=useState(false);
  const {rival}=transfer.target;
  const opening=PLAN_LABELS[ru?'ru':'en'][transfer.A.plan];
  const side=transfer.A.side==='left' ? t('receive left','приём слева')
    : transfer.A.side==='right' ? t('receive right','приём справа')
    : t('default receiving side','обычная сторона приёма');
  async function select(slot:'A'|'B',keyboard:boolean) {
    setFailed(false);
    if (!await apply(slot,keyboard)) setFailed(true);
  }
  return <details data-testid="crown-air-transfer">
    <summary className="x2-small" style={{minHeight:44, alignContent:'center'}}>
      {t(`Take this build to ${rival}`,`Попробовать сборку против ${rival}`)}
    </summary>
    <p className="x2-small">{t('Use the same saved kit, but open with the plan and side you actually won with against this pair.',
      'Комплект останется тем же. Начните с тактикой и стороной, с которыми вы уже побеждали эту пару.')}</p>
    <p className="x2-small" data-testid="crown-air-transfer-opening">{rival} · {opening} · {side}</p>
    <p className="x2-small">{t('Look for a Net Rush chance against a different pair, or leave the point free and use ordinary shots. Your saved builds stay as they are.',
      'Ищите момент для рывка против другой пары или оставьте очко свободным и играйте обычными ударами. Сохранённые сборки не изменятся.')}</p>
    <div className="x2-row" style={{flexWrap:'wrap'}}>
      {(['A','B'] as const).map(slot=><button type="button" className={`x2-btn${slot==='B'?' is-quiet':''}`}
        style={{minHeight:44}} key={slot} disabled={disabled} data-testid={`crown-air-transfer-use-${slot}`}
        onClick={event=>{void select(slot,event.detail===0);}}>
        {slot==='A' ? t('Prepare with Net Rush','Подготовиться с рывком') : t('Prepare ordinary play','Подготовить обычную игру')}
      </button>)}
    </div>
    {failed && <p role="status" className="x2-small">{t('This preparation is no longer available. Your saved builds were not replaced.',
      'Эта подготовка больше недоступна. Сохранённые сборки не изменены.')}</p>}
  </details>;
}

export function CrownAirComparisonCard({comparison,namespace,career,disabled,ru,t,save,open,transfer,applyTransfer}: {
  comparison:CrownAirComparison; namespace:string; career:number; disabled:boolean; ru:boolean; t:T;
  save:()=>boolean; open:(keyboard:boolean)=>void;
  transfer?:Transfer; applyTransfer?:(slot:'A'|'B',keyboard:boolean)=>Promise<boolean>;
}) {
  const [expanded,setExpanded]=useState(false);
  const [failed,setFailed]=useState(false);
  const saved=readMatchRecipes(namespace,career);
  const matched=sameRecipe(saved.A,comparison.a) && sameRecipe(saved.B,comparison.b);
  const occupied=Boolean(saved.A || saved.B);
  const side=comparison.a.side==='left' ? t('receive left','приём слева')
    : comparison.a.side==='right' ? t('receive right','приём справа')
    : t('default receiving side','обычная сторона приёма');
  const plan=PLAN_LABELS[ru?'ru':'en'][comparison.a.plan];
  return <div data-testid="crown-air-comparison">
    <button type="button" className="x2-btn is-quiet" style={{minHeight:44}}
      data-testid="crown-air-comparison-review" disabled={disabled} aria-expanded={expanded}
      onClick={()=>{setExpanded(value=>!value);setFailed(false);}}>
      {t('Compare Net Rush with ordinary play','Сравнить рывок к сетке с обычной игрой')}
    </button>
    {expanded && <div data-testid="crown-air-comparison-details">
      <p className="x2-small">{comparison.rival} · {plan} · {side}</p>
      <p className="x2-small">{t('Both use your current owned kit and the same earned point budget. Only the equipped technique changes.',
        'Комплект и бюджет заработанных очков одинаковы. Меняется только оснащённый приём.')}</p>
      <ul className="x2-small">
        <li>{t(`A: Net Rush · ${comparison.points[0]} free points`,`A: Рывок к сетке · свободных очков: ${comparison.points[0]}`)}</li>
        <li>{t(`B: ordinary play · ${comparison.points[1]} free points`,`B: обычная игра · свободных очков: ${comparison.points[1]}`)}</li>
      </ul>
      {occupied && !matched && <p className="x2-small" role="status">
        {t('Your saved A/B builds will not be replaced. You can still review them on Matchday.',
          'Ваши сборки A/B не будут заменены. Их можно по-прежнему открыть на странице матча.')}
      </p>}
      {failed && <p className="x2-small" role="status">{t('Could not save the pair. Existing builds were not replaced.',
        'Не удалось сохранить пару. Существующие сборки не заменены.')}</p>}
      {matched || occupied
        ? <button type="button" className="x2-btn" style={{minHeight:44}} data-testid="crown-air-comparison-open"
            disabled={disabled} onClick={event=>open(event.detail===0)}>
            {matched ? t('Open this A/B matchup','К сравнению A/B') : t('Review existing builds','К существующим сборкам')}
          </button>
        : <button type="button" className="x2-btn" style={{minHeight:44}} data-testid="crown-air-comparison-save"
            disabled={disabled} onClick={event=>{if(save()) open(event.detail===0); else setFailed(true);}}>
            {t('Save both and open Matchday','Сохранить обе сборки и открыть матч')}
          </button>}
      {transfer && applyTransfer && <CrownAirTransfer key={transfer.target.rival} transfer={transfer}
        apply={applyTransfer} disabled={disabled} ru={ru} t={t} />}
    </div>}
  </div>;
}
