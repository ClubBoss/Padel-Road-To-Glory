import { Crosshair, Shield, Zap } from 'lucide-react';
import type { KeyboardEvent } from 'react';
import type { MatchPlan } from '../../core/match/rallyTrace';
import { DELTA_PLANS } from '../w19/deltaEngine';
import type { T } from './waveX2Model';

const icons = { balanced: Crosshair, net_pressure: Zap, patient_defense: Shield };

export function LivingPlans({ plan, labels, onSelect, locked, t }: {
  plan: MatchPlan;
  labels: Record<MatchPlan, string>;
  onSelect: (plan: MatchPlan) => void;
  locked: boolean;
  t: T;
}) {
  const handleKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const step = event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1
      : event.key === 'ArrowUp' || event.key === 'ArrowLeft' ? -1 : 0;
    if (!step || locked) return;
    event.preventDefault();
    const next = DELTA_PLANS[(index + step + DELTA_PLANS.length) % DELTA_PLANS.length]!;
    event.currentTarget.parentElement?.querySelector<HTMLButtonElement>(`[data-testid="wx-plan-${next}"]`)?.focus();
    onSelect(next);
  };
  return (
    <div className="living-plans" role="radiogroup" aria-label={t('Game plan', 'План на игру')} aria-describedby="living-plan-hint">
      {DELTA_PLANS.map((choice, index) => {
        const Icon = icons[choice];
        return (
          <button key={choice} type="button" role="radio" aria-checked={plan === choice} tabIndex={plan === choice ? 0 : -1}
            data-testid={`wx-plan-${choice}`} disabled={locked} onKeyDown={event => handleKey(event, index)} onClick={() => onSelect(choice)}>
            <Icon size={15} aria-hidden="true"/>
            <span>{labels[choice]}</span>
          </button>
        );
      })}
    </div>
  );
}
