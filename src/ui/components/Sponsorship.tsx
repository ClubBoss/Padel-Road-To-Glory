import { Handshake, Users } from 'lucide-react';
import { useGameStore } from '../../application/store/gameStore';
import { ECONOMY, payoutSchedule } from '../../content/catalogs/economyConfig';
import { formatCashCents } from '../../core/economy/ledger';
import { canSignSponsorship, careerFans } from '../../core/progression/sponsorship';

export function Sponsorship() {
  const state = useGameStore((s) => s.state);
  const sign = useGameStore((s) => s.cmdSignSponsorship);
  if (!state.league.totalPlayed) return null;
  const fans = careerFans(state);
  const deal = state.sponsorship;
  const terms = ECONOMY.sponsorship;
  const signedTerms = deal && payoutSchedule(deal.payoutVersion)?.sponsorship;
  const eligible = canSignSponsorship(state);
  const fanPct = Math.min(100, Math.round((fans / Math.max(1, terms.minimumFans)) * 100));
  const activeDeal = Boolean(deal && signedTerms && deal.paidInstallments < signedTerms.installments);

  return (
    <details
      open={eligible || activeDeal}
      className={`padel-panel rounded-xl border px-3 ${eligible ? 'border-[#E8A449]/75' : ''}`}
      data-testid="sponsorship"
    >
      <summary className="min-h-[44px] flex items-center justify-between gap-2 cursor-pointer text-sm font-semibold">
        <span className="inline-flex items-center gap-1.5 min-w-0">
          <Users className="w-4 h-4 text-[#E8A449] shrink-0" aria-hidden="true" />
          <span className="truncate">{fans} fans · Local sponsor</span>
        </span>
        {eligible ? (
          <span className="text-[11px] font-bold text-[#E8A449] shrink-0">Offer ready</span>
        ) : activeDeal && signedTerms && deal ? (
          <span className="text-[11px] font-mono-nums text-[#62BF94] shrink-0">
            {deal.paidInstallments}/{signedTerms.installments} paid
          </span>
        ) : (
          <span className="text-[11px] font-mono-nums text-[#B5ABA0] shrink-0">
            {fans}/{terms.minimumFans} fans
          </span>
        )}
      </summary>
      <div className="pb-3 flex flex-col gap-2 text-xs text-[var(--padel-paper)]">
        {/* Fan momentum meter */}
        {fans < terms.minimumFans && (
          <div>
            <div className="h-1.5 rounded-full bg-[#121B22] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#E8A449] transition-all duration-300"
                style={{ width: `${fanPct}%` }}
              />
            </div>
            <p className="mt-1 text-[11px] text-[#C6BCB0]">
              Earn {terms.minimumFans} fans and win a league fixture to unlock your local club sponsor.
            </p>
          </div>
        )}

        {/* Active sponsor installment progress */}
        {deal && signedTerms && (
          <div className="rounded-lg bg-[#121B22] border border-[#FFE8C8]/10 p-2">
            <div className="flex items-center justify-between text-[11px] mb-1.5">
              <span className="font-semibold text-[#F5EFE6]">Sponsor payout track</span>
              <span className="font-mono-nums text-[#62BF94]">
                {deal.paidInstallments}/{signedTerms.installments} installments paid
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1" aria-hidden="true">
              {Array.from({ length: signedTerms.installments }).map((_, idx) => (
                <div
                  key={idx}
                  className={`h-1.5 rounded-full ${
                    idx < deal.paidInstallments ? 'bg-[#62BF94]' : 'bg-[#28353D]'
                  }`}
                />
              ))}
            </div>
          </div>
        )}

        {eligible ? (
          <>
            <button
              type="button"
              onClick={sign}
              className="min-h-[44px] w-full rounded-xl bg-[#E8A449] hover:bg-[#F2B560] text-[#14131A] font-bold px-3 py-2 inline-flex items-center justify-center gap-1.5"
            >
              <Handshake className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                Sign local sponsor · {terms.installments} × {formatCashCents(terms.installmentCents)}
              </span>
            </button>
            <p className="text-[11px] text-[#C6BCB0]">
              An installment arrives every {terms.intervalMs / 3_600_000} hours automatically — including while you&apos;re away.
            </p>
          </>
        ) : (
          fans >= terms.minimumFans && (
            <p className="text-[11px] text-[#C6BCB0]">
              After the deal pays out, one more league win earns a fresh renewal offer.
            </p>
          )
        )}
      </div>
    </details>
  );
}
