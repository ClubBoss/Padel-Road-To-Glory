import { ChevronDown } from 'lucide-react';
import './partnershipPursuit.css';
import type { DeltaState } from '../w19/deltaEngine';
import type { NextMatch, T } from '../waveX2/waveX2Model';
import { availablePartnershipTargets, partnershipPursuit, type PartnershipPursuit as Goal } from './partnershipPursuit';

export type PartnershipPursuitControls = {
  namespace: string;
  goal: Goal | undefined;
  intent: NextMatch | null | undefined;
  choose: (partner: string) => void;
  stop: () => void;
  open: (keyboard: boolean) => void;
};

export function PartnershipPursuit({state, t, controls}: {state: DeltaState; t: T; controls:PartnershipPursuitControls}) {
  const {namespace, goal, intent, choose, stop, open} = controls;
  const view = partnershipPursuit(state, namespace, goal, intent);
  const available = availablePartnershipTargets(state);
  if (!view && (!available.length || !intent?.live || intent.champion || intent.arenaEvent || intent.elite ||
      !intent.ordinaryName || state.draft || state.tour?.active)) return null;
  return <details className="clubhouse-career-practice lw-partnership-pursuit" data-testid="wx-partnership-pursuit">
    <summary><span>{view?.complete ? t(`Goal reached · ${view.partner.name}`, `Цель достигнута · ${view.partner.name}`)
      : view ? t(`Partnership goal · ${view.partner.name}`, `Цель пары · ${view.partner.name}`)
      : t('Pick a partnership goal', 'Выбрать цель для пары')}</span><ChevronDown size={16} aria-hidden="true" /></summary>
    {view ? <>
      <p className="x2-small" aria-live="polite" data-testid="wx-partnership-progress">
        {view.complete ? (view.needed === 1 ? t(`Goal reached: First recorded set won with ${view.partner.name}.`,
            `Цель достигнута: первая учтённая победа с ${view.partner.name}.`)
          : t(`Goal reached: ${view.needed} recorded sets won with ${view.partner.name}.`,
            `Цель достигнута: учтённые победы с ${view.partner.name} · ${view.needed}.`))
          : t(`Recorded sets won with ${view.partner.name}: ${view.progress}/${view.needed}.`,
            `Учтённые победы с ${view.partner.name}: ${view.progress}/${view.needed}.`)}
      </p>
      {!view.complete && !view.action && <p className="x2-small">{t('This goal can wait until a regular set is available.',
        'Можно вернуться к цели, когда будет доступен обычный сет.')}</p>}
      <div className="lw-partnership-actions">
        {view.action && <button type="button" className="x2-btn is-small" data-testid="wx-partnership-action"
          onClick={event => open(event.detail === 0)}>
          {view.action.kind === 'roster'
            ? t(`Review ${view.partner.name} in Partners`, `К выбору напарника: ${view.partner.name}`)
            : t(`Review set vs ${view.action.rival}`, `К подготовке: ${view.action.rival}`)}
        </button>}
        <button type="button" className="x2-btn is-small is-quiet" onClick={stop}>
          {view.complete ? t('Choose another goal', 'Выбрать новую цель') : t('Stop following', 'Перестать отслеживать')}
        </button>
      </div>
    </> : <>
      <p className="x2-small">{t('Keep building your regular pair or try to earn a win with a different partner. Optional, with no extra rewards.',
        'Укрепляйте постоянную пару или попробуйте выиграть с другим напарником. Это необязательно и без дополнительных наград.')}</p>
      <div className="lw-partnership-actions">
        {available.map(partner => <button key={partner.id} type="button" className="x2-btn is-small"
          data-testid={`wx-partnership-pick-${partner.id}`} onClick={() => choose(partner.id)}>
          {partner.id === state.athlete.selectedPartnerId ? t(`Build with ${partner.name}`, `Развивать пару с ${partner.name}`)
            : t(`Win with ${partner.name}`, `Выиграть с ${partner.name}`)}
        </button>)}
      </div>
    </>}
  </details>;
}
