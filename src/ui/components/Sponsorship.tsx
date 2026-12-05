import { useGameStore } from '../../application/store/gameStore';
import { ECONOMY, payoutSchedule } from '../../content/catalogs/economyConfig';
import { formatCashCents } from '../../core/economy/ledger';
import { canSignSponsorship, careerFans } from '../../core/progression/sponsorship';

export function Sponsorship() {
  const state = useGameStore(s => s.state);
  const sign = useGameStore(s => s.cmdSignSponsorship);
  if (!state.league.totalPlayed) return null;
  const fans = careerFans(state);
  const deal = state.sponsorship;
  const terms = ECONOMY.sponsorship;
  const signedTerms = deal && payoutSchedule(deal.payoutVersion)?.sponsorship;
  const eligible = canSignSponsorship(state);
  return <details className="padel-panel rounded-xl border px-3" data-testid="sponsorship">
    <summary className="min-h-[44px] content-center cursor-pointer text-sm font-semibold">{fans} fans · Local sponsor</summary>
    <div className="pb-3 text-xs text-[var(--padel-paper)]">
      {deal && signedTerms && <p>{deal.paidInstallments}/{signedTerms.installments} installments paid.</p>}
      {eligible ? <button type="button" onClick={sign} className="min-h-[44px] w-full rounded-lg padel-control mt-2">
        Sign local sponsor · {terms.installments} × {formatCashCents(terms.installmentCents)}
      </button> : <p>{fans < terms.minimumFans ? `Earn ${terms.minimumFans} fans and win a league fixture to qualify.`
        : 'After the deal pays out, one more league win earns a new offer.'}</p>}
      {eligible && <p className="mt-1">An installment every {terms.intervalMs / 3_600_000} hours. Payments arrive automatically.</p>}
    </div>
  </details>;
}
