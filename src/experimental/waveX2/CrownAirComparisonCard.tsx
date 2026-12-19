import { useState } from 'react';
import { PLAN_LABELS } from './LivingPlans';
import { readMatchRecipes, sameRecipe } from './careerBuild';
import type { CrownAirComparison } from './crownAirComparison';
import type { T } from './waveX2Model';

export function CrownAirComparisonCard({comparison,namespace,career,disabled,ru,t,save,open}: {
  comparison:CrownAirComparison; namespace:string; career:number; disabled:boolean; ru:boolean; t:T;
  save:()=>boolean; open:(keyboard:boolean)=>void;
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
    </div>}
  </div>;
}
