import type { DeltaState } from '../w19/deltaEngine';
import { confirmedBankReview, type BankInvestment } from './bankInvestment';
import type { IncState } from './state';

type ReviewSection = 'inc2-move-row' | `inc2-track-${'power' | 'agility' | 'control'}`;

/** The existing receipt/quote remains authoritative. Navigate to context, not to its spending button. */
export function fundedBankReviewSection(plan: BankInvestment, inc: IncState, state: DeltaState): ReviewSection | undefined {
  if ((plan.kind === 'trainer' && plan.exactRankReview) || !confirmedBankReview(plan, inc, state)) return;
  return plan.kind === 'move' ? 'inc2-move-row' : `inc2-track-${plan.track}`;
}

export function openFundedBankReview(panel: HTMLElement, target: ReviewSection, keyboard: boolean) {
  const section = panel.querySelector<HTMLElement>(`[data-testid="${target}"]`);
  if (!section) return;
  const details = section.closest('details');
  if (details) details.open = true;
  section.scrollIntoView({block:'nearest', behavior:'instant'});
  if (keyboard) section.focus({preventScroll:true});
}
