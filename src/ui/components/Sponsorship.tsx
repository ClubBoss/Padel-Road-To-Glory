import { Handshake, Users } from 'lucide-react';
import { useGameStore } from '../../application/store/gameStore';
import { payoutSchedule } from '../../content/catalogs/economyConfig';
import { formatCashCents } from '../../core/economy/ledger';
import {
  canSignSponsorship,
  careerFans,
  nextSponsorOfferTerms,
  sponsorDealInstallmentCents,
} from '../../core/progression/sponsorship';

export function Sponsorship() {
  const state = useGameStore((s) => s.state);
  const sign = useGameStore((s) => s.cmdSignSponsorship);
  if (!state.league.totalPlayed) return null;
  const fans = careerFans(state);
  const deal = state.sponsorship;
  const offer = nextSponsorOfferTerms(state);
  const signedTerms = deal && payoutSchedule(deal.payoutVersion)?.sponsorship;
  const signedAmount = deal ? sponsorDealInstallmentCents(deal) : offer.installmentCents;
  const eligible = canSignSponsorship(state);
  const fanPct = Math.min(100, Math.round((fans / Math.max(1, offer.minimumFans)) * 100));
  const activeDeal = Boolean(deal && signedTerms && deal.paidInstallments < signedTerms.installments);
  const activeIntervalHours = signedTerms ? signedTerms.intervalMs / 3_600_000 : offer.intervalMs / 3_600_000;

  return (
    <details
      open={eligible || activeDeal}
      className={`padel-panel rounded-xl border px-3 ${eligible ? 'border-[#E8A449]/75' : ''}`}
      data-testid="sponsorship"
    >
      <summary className="min-h-[44px] flex items-center justify-between gap-2 cursor-pointer text-sm font-semibold">
        <span className="inline-flex items-center gap-1.5 min-w-0">
          <Users className="w-4 h-4 text-[#E8A449] shrink-0" aria-hidden="true" />
          <span className="truncate">{fans} fans · {offer.tierLabel}</span>
        </span>
        {eligible ? (
          <span className="text-[11px] font-bold text-[#E8A449] shrink-0">Offer ready</span>
        ) : activeDeal && signedTerms && deal ? (
          <span className="text-[11px] font-mono-nums text-[#62BF94] shrink-0">
            {deal.paidInstallments}/{signedTerms.installments} · {formatCashCents(signedAmount)}
          </span>
        ) : (
          <span className="text-[11px] font-mono-nums text-[#B5ABA0] shrink-0">
            {fans}/{offer.minimumFans} fans
          </span>
        )}
      </summary>
      <div className="pb-3 flex flex-col gap-2 text-xs text-[var(--padel-paper)]">
        {/* Fan momentum meter */}
        {fans < offer.minimumFans && (
          <div>
            <div className="h-1.5 rounded-full bg-[#121B22] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#E8A449] transition-all duration-300"
                style={{ width: `${fanPct}%` }}
              />
            </div>
            <p className="mt-1 text-[11px] text-[#C6BCB0]">
              Earn {offer.minimumFans} fans and win a league fixture to unlock your {offer.tierLabel.toLowerCase()}.
            </p>
          </div>
        )}

        {/* Active sponsor installment progress */}
        {deal && signedTerms && (
          <div className="rounded-lg bg-[#121B22] border border-[#FFE8C8]/10 p-2">
            <div className="flex items-center justify-between text-[11px] mb-1.5">
              <span className="font-semibold text-[#F5EFE6]">
                {formatCashCents(signedAmount)} every {activeIntervalHours}h
              </span>
              <span className="font-mono-nums text-[#62BF94]">
                {deal.paidInstallments}/{signedTerms.installments} paid
              </span>
            </div>
            <div
              className="grid gap-1"
              style={{ gridTemplateColumns: `repeat(${signedTerms.installments}, minmax(0, 1fr))` }}
              aria-hidden="true"
            >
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
                Sign {offer.tierLabel.toLowerCase()} · {offer.installments} × {formatCashCents(offer.installmentCents)}
              </span>
            </button>
            <p className="text-[11px] text-[#C6BCB0]">
              {formatCashCents(offer.totalCents)} total over {(offer.installments * offer.intervalMs) / 3_600_000}h — arrives automatically while you play or step away.
            </p>
          </>
        ) : (
          fans >= offer.minimumFans && (
            <p className="text-[11px] text-[#C6BCB0]">
              After the deal pays out, one more league win earns a fresh renewal offer.
            </p>
          )
        )}
      </div>
    </details>
  );
}
