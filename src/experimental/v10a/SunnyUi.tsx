import { ArrowRight, Compass, Dumbbell, Film, Flag, Target, Zap } from 'lucide-react';
import type { ReactNode } from 'react';
import type { PrimaryAxes } from '../../core/types';
import { formatCashCents } from '../../core/economy/ledger';

export type Localize = (en: string, ru: string) => string;
const axes = ['power','agility','control'] as const;
const labels = {power:['Power','Сила'],agility:['Agility','Ловкость'],control:['Control','Контроль']} as const;
const icons = {power:Dumbbell,agility:Zap,control:Target};

export function AttributeTiles({values,t}: {values:PrimaryAxes;t:Localize}) {
  return <dl className="sunny-stats" aria-label={t('Trained attributes','Тренируемые характеристики')}>
    {axes.map(axis=>{
      const Icon = icons[axis];
      return <div key={axis}><dt><Icon size={16} aria-hidden="true"/>{t(labels[axis][0],labels[axis][1])}</dt><dd>{values[axis]}</dd></div>;
    })}
  </dl>;
}

export function CareerObjective({goal,t,action}: {goal:string;t:Localize;action:ReactNode}) {
  return <section className="sunny-objective" aria-label={t('Career objective','Цель карьеры')}>
    <div className="sunny-objective-copy">
      <Compass size={22} aria-hidden="true"/>
      <div><p className="sunny-kicker">{t('Next objective','Следующая цель')}</p>
        <p data-testid="delta-next-goal">{goal}</p>
      </div>
    </div>
    {action}
  </section>;
}

export function MatchDay({opponent,portrait,frontier,style,partner,side,progress,plan,ready,action,t}: {
  opponent:string;portrait:ReactNode;frontier:string;style:string;partner?:string;side:string;progress:string;plan:string;ready?:string;action:ReactNode;t:Localize;
}) {
  return <section className="sunny-matchday" aria-label={t('Next match','Следующий матч')}>
    <div className="sunny-kicker"><Flag size={13} aria-hidden="true"/>{frontier}</div>
    <div className="sunny-matchup">{portrait}<div><h2>{opponent}</h2><p>{style}</p></div></div>
    <div className="sunny-match-action">{action}</div>
    <div className="sunny-match-meta">
      {partner && <span>{t('With','В паре с')} <strong>{partner}</strong></span>}
      <span>{side}</span>
      <span>{plan}</span>
      <span>{progress}</span>
      {ready && <strong>{ready}</strong>}
    </div>
  </section>;
}

export function PurseBreakdown({gross,exchange,t}: {gross:number;exchange:number;t:Localize}) {
  return <dl className="sunny-purse" data-testid="v10a-purse">
    <div><dt>{t('Set purse','Приз за сет')}</dt><dd>{formatCashCents(gross)}</dd></div>
    <div><dt>{t('For the racket','За ракетку')}</dt><dd>{exchange ? '−' : ''}{formatCashCents(exchange)}</dd></div>
    <div><dt>{t('Cash received','На руки')}</dt><dd>{formatCashCents(gross-exchange)}</dd></div>
  </dl>;
}

export function ReviewBatchButton({yieldXp,seconds,t,disabled,onClick}: {
  yieldXp:number;seconds:number;t:Localize;disabled:boolean;onClick:()=>void;
}) {
  return <button type="button" className="padel-control sunny-batch" data-testid="v9a-review-batch" disabled={disabled} onClick={onClick}>
    <Film size={18} aria-hidden="true"/>
    <span>{t('Queue 3 free reviews','3 бесплатных разбора')}<small>+{yieldXp} XP · {seconds} {t('sec total','с всего')}</small></span>
    <ArrowRight size={16} aria-hidden="true"/>
  </button>;
}
