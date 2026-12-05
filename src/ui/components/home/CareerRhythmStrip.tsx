import { Award, ClipboardCheck, Handshake, Sparkles } from 'lucide-react';
import { useGameStore } from '../../../application/store/gameStore';
import { ECONOMY, payoutSchedule } from '../../../content/catalogs/economyConfig';
import { isFeatureUnlocked } from '../../../core/discovery/discovery';
import { formatCashCents } from '../../../core/economy/ledger';
import { getCareerStage } from '../../../core/progression/careerPresentation';
import {
  DEVELOPMENT_PROGRAMS,
  developmentAvailable,
} from '../../../core/progression/developmentPrograms';
import {
  canSignSponsorship,
  careerFans,
  sponsorDealInstallmentCents,
} from '../../../core/progression/sponsorship';

/**
 * Calm, honest Career Stage & Active Idle Rhythm strip on Home.
 * Clearly distinguishes permanent career progression, active offline coaching,
 * and earned passive sponsorship income — zero invented currencies or dashboard clutter.
 */
export function CareerRhythmStrip() {
  const state = useGameStore((s) => s.state);
  const nowMs = useGameStore((s) => s.nowMs);
  const setActiveTab = useGameStore((s) => s.setActiveTab);

  // Keep Minute-0 ultra-focused until the player finishes their first shift/drill
  if (!isFeatureUnlocked(state, 'court_preview')) return null;

  const stage = getCareerStage(state);
  const devOpen = developmentAvailable(state);
  const run = state.developmentRun;
  const minsLeft = run ? Math.max(1, Math.ceil((run.endsAtMs - nowMs) / 60_000)) : 0;

  const fans = careerFans(state);
  const deal = state.sponsorship;
  const signedTerms = deal && payoutSchedule(deal.payoutVersion)?.sponsorship;
  const activeSponsor = Boolean(deal && signedTerms && deal.paidInstallments < signedTerms.installments);
  const sponsorReady = canSignSponsorship(state);

  return (
    <section
      aria-label="Career milestone and idle progress"
      data-testid="career-rhythm-strip"
      className="mx-3 mb-2 rounded-xl padel-panel border p-3 flex flex-col gap-2.5"
    >
      {/* Career Stage & 5-Step Journey */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5 shrink-0" style={{ color: stage.accent }} aria-hidden="true" />
            <span className="text-xs font-extrabold text-[var(--padel-paper)]">
              {stage.label}
            </span>
          </div>
          <p className="text-[11px] text-[var(--padel-muted)] leading-snug mt-0.5">
            {stage.nextMilestone}
          </p>
        </div>
        <div
          className="flex items-center gap-1 pt-1 shrink-0"
          role="progressbar"
          aria-label="Career stage"
          aria-valuemin={1}
          aria-valuemax={5}
          aria-valuenow={stage.index}
          aria-valuetext={`${stage.label}, stage ${stage.index} of 5`}
        >
          {[1, 2, 3, 4, 5].map((step) => (
            <span
              key={step}
              className="w-2 h-2 rounded-sm"
              style={{
                backgroundColor: step <= stage.index ? stage.accent : 'rgba(183,195,197,0.2)',
              }}
            />
          ))}
        </div>
      </div>

      {/* Distinct Active Idle Channels: Offline Skill Development vs Passive Sponsor Income */}
      <div className="grid grid-cols-2 gap-1.5 text-[11px]">
        <div className="rounded-lg padel-inset border px-2.5 py-2 flex flex-col gap-0.5">
          <div className="flex items-center gap-1 text-[var(--padel-muted)] font-semibold">
            <ClipboardCheck className="w-3 h-3 text-[#7AB8EC] shrink-0" aria-hidden="true" />
            <span className="truncate">Offline skill</span>
          </div>
          {run ? (
            <div className="font-bold text-[#9AD0F5] truncate font-mono-nums">
              {minsLeft}m · +{run.xp} XP
            </div>
          ) : devOpen ? (
            <div className="font-semibold text-[#62BF94] truncate">
              Coach Elena free
            </div>
          ) : (
            <div className="text-[var(--padel-muted)] truncate">Opens after drill</div>
          )}
          <div className="text-[10px] text-[var(--padel-muted)]/80 truncate">
            {run ? DEVELOPMENT_PROGRAMS[run.id].name : 'Grows while away'}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('court')}
          className="rounded-lg padel-inset border px-2.5 py-2 text-left flex flex-col gap-0.5 hover:border-[var(--padel-sand)]/60 transition-colors"
        >
          <div className="flex items-center gap-1 text-[var(--padel-muted)] font-semibold">
            {sponsorReady ? (
              <Sparkles className="w-3 h-3 text-[#E8A449] shrink-0" aria-hidden="true" />
            ) : (
              <Handshake className="w-3 h-3 text-[#E8A449] shrink-0" aria-hidden="true" />
            )}
            <span className="truncate">Sponsor income</span>
          </div>
          {activeSponsor && deal && signedTerms ? (
            <div className="font-bold text-[#62BF94] truncate font-mono-nums">
              {deal.paidInstallments}/{signedTerms.installments} · {formatCashCents(sponsorDealInstallmentCents(deal))}
            </div>
          ) : sponsorReady ? (
            <div className="font-bold text-[#F4C87A] truncate">Offer ready on Court</div>
          ) : (
            <div className="font-semibold text-[var(--padel-paper)] truncate font-mono-nums">
              {fans}/{ECONOMY.sponsorship.minimumFans} fans
            </div>
          )}
          <div className="text-[10px] text-[var(--padel-muted)]/80 truncate">
            {activeSponsor && signedTerms
              ? `Auto-paid every ${signedTerms.intervalMs / 3_600_000}h`
              : 'Earned via matches'}
          </div>
        </button>
      </div>
    </section>
  );
}
