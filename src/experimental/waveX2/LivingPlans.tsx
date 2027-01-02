import { PlanCourt } from '../careerWorld/MiniCourt';
import { careerWorldPage } from '../careerWorld/flag';
import { WORLD_PLAN } from '../careerWorld/planNames';
import { Crosshair, Shield, Zap } from 'lucide-react';
import type { KeyboardEvent } from 'react';
import type { MatchPlan } from '../../core/match/rallyTrace';
import { DELTA_PLANS } from '../w19/deltaEngine';
import type { T } from './waveX2Model';

const icons = { balanced: Crosshair, net_pressure: Zap, patient_defense: Shield };

const worldWords = (i: 0 | 1) => Object.fromEntries(DELTA_PLANS.map(p => [p, WORLD_PLAN[p][i]])) as Record<MatchPlan, string>;
export const PLAN_LABELS: Record<'en' | 'ru', Record<MatchPlan, string>> = careerWorldPage() ? { en: worldWords(0), ru: worldWords(1) } : {
  en: { balanced: 'Balanced', net_pressure: 'Net pressure', patient_defense: 'Defend' },
  ru: { balanced: 'Баланс', net_pressure: 'У сетки', patient_defense: 'Защита' },
};

export function LivingPlans({ plan, labels, onSelect, locked, t, label, describedBy = 'living-plan-hint', testIdPrefix = 'wx-plan', records, suggested }: {
  plan: MatchPlan;
  labels: Record<MatchPlan, string>;
  onSelect: (plan: MatchPlan) => void;
  locked: boolean;
  t: T;
  label?: string;
  describedBy?: string;
  testIdPrefix?: string;
  /** Existing Scout suggestion, visual only; never changes the chosen radio. */
  suggested?: MatchPlan;
  /** Career World: own sets won and lost on each plan against this pair. */
  records?: readonly { plan: MatchPlan; won: number; lost: number }[];
}) {
  const handleKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const step = event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1
      : event.key === 'ArrowUp' || event.key === 'ArrowLeft' ? -1 : 0;
    if (!step || locked) return;
    event.preventDefault();
    const next = DELTA_PLANS[(index + step + DELTA_PLANS.length) % DELTA_PLANS.length]!;
    event.currentTarget.parentElement?.querySelector<HTMLButtonElement>(`[data-testid="${testIdPrefix}-${next}"]`)?.focus();
    onSelect(next);
  };
  return (
    <div className="living-plans" role="radiogroup" aria-label={label ?? t('Game plan', 'План на игру')} aria-describedby={describedBy}>
      {DELTA_PLANS.map((choice, index) => {
        const Icon = icons[choice], own = records?.find(r => r.plan === choice), all = own ? own.won + own.lost : 0;
        return (
          <button key={choice} type="button" role="radio" aria-checked={plan === choice} tabIndex={plan === choice ? 0 : -1}
            data-testid={`${testIdPrefix}-${choice}`} data-suggested={!locked&&suggested===choice||undefined} disabled={locked} onKeyDown={event => handleKey(event, index)} onClick={() => onSelect(choice)}>
            {careerWorldPage() ? <PlanCourt plan={choice} /> : <Icon size={15} aria-hidden="true"/>}
            <span>{labels[choice]}{!locked&&suggested===choice&&<small className="cw-plan-suggested" data-testid="cw-plan-suggested">{t('Suggested','Рекомендуется')}</small>}</span>
            {own && all > 0 && <span className="cw-plan-own" role="img" aria-label={t(`Against this pair: ${own.won} won, ${own.lost} lost`, `Against this pair: ${own.won} won, ${own.lost} lost`)}>
              <i><em style={{ width: `${own.won / all * 100}%` }} /></i><b className="x2-num">{own.won}–{own.lost}</b></span>}
          </button>
        );
      })}
    </div>
  );
}
