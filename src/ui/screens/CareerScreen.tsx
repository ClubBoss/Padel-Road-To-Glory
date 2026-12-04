import { useState } from 'react';
import { PracticeMatchView } from '../components/PracticeMatchView';
import { simulatePracticeMatch, type PracticeMatch } from '../../core/match/practiceMatch';
import { Check, Info, Shield, Users } from 'lucide-react';
import { useGameStore } from '../../application/store/gameStore';
import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { createCourtPracticePreviewSnapshot } from '../../core/match/contracts';
import type { CourtSide } from '../../core/types';
import { ArchetypeBadge } from '../components/ArchetypeBadge';
import { NpcPortrait } from '../components/NpcPortrait';
import { PhaserCanvasHost } from '../components/PhaserCanvasHost';
import { RacketThumbnail } from '../components/RacketThumbnail';

/**
 * Court & Doubles Formation Screen (P00 Court Preview + Partner Synergy).
 * Explicitly labels P00 Court Preview as non-authoritative ($0 / 0 XP / 0 rating)
 * awaiting P01 (Match Fun Lab) and reserves P05.TACTICAL-MOMENTS modes.
 */
export function CareerScreen() {
  const state = useGameStore((s) => s.state);
  const [match, setMatch] = useState<PracticeMatch | null>(null);
  const [attempt, setAttempt] = useState(0);
  const cmdSetPreferredSide = useGameStore((s) => s.cmdSetPreferredSide);
  const cmdSelectPartner = useGameStore((s) => s.cmdSelectPartner);

  const preview = createCourtPracticePreviewSnapshot(state);
  const partners = Object.values(PARTNERS_CATALOG);

  if (match) return <PracticeMatchView match={match} reducedMotion={state.settings.reducedMotion} onClose={() => setMatch(null)} />;

  return (
    <div className="flex flex-col flex-1 pb-4">
      {/* Live 2x2 Padel Court Architecture Preview */}
      <div className="w-full bg-[#141826] border-b border-[#FFE8C8]/12">
        <PhaserCanvasHost mode="court" />
      </div>

      <div className="px-3 pt-3 flex flex-col gap-3">
        {/* Honest P00 Placeholder Disclosure Banner */}
        <section
          data-testid="p00-court-preview-notice"
          className="rounded-xl bg-[#1A2030] border border-[#7AB8EC]/35 p-3 flex items-start gap-2.5"
        >
          <Info className="w-4 h-4 text-[#7AB8EC] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="min-w-0">
            <div className="text-xs font-bold text-[#F5EFE6]">
              Doubles practice
            </div>
            <p className="text-[11px] text-[#C6BCB0] leading-snug mt-0.5">
              Play a short automatic doubles set with your current athlete, racket and partner. Practice is free and does not record career results.
            </p>
            <button type="button" data-testid="start-practice-match" className="mt-2 min-h-[44px] rounded-xl bg-[#E8A449] text-[#14131A] px-4 py-2 text-xs font-bold"
              onClick={() => { setMatch(simulatePracticeMatch(state, String(state.createdAtMs) + ':practice:' + attempt)); setAttempt(n => n + 1); }}>
              Play practice set
            </button>
          </div>
        </section>

        {/* Court Side Selector + Active Pair Summary */}
        <section className="rounded-2xl bg-[#1C1929] border border-[#FFE8C8]/12 p-3.5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-[#E8A449]" aria-hidden="true" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#F5EFE6]">
                Your Court Side
              </h2>
            </div>
            <span
              className={`text-[11px] font-semibold ${
                preview.sideFit === 'natural' ? 'text-[#62BF94]' : 'text-[#E8A449]'
              }`}
            >
              {preview.sideFit === 'natural' ? 'Natural Pair Split' : 'Adjusted Pair Split'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Preferred court side">
            {(
              [
                ['left', 'Left · Revés', 'Overhead finish & net pressure'],
                ['right', 'Right · Drive', 'Defense, lobs & point control'],
              ] as [CourtSide, string, string][]
            ).map(([side, label, sub]) => {
              const active = state.preferredSide === side;
              return (
                <button
                  key={side}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => cmdSetPreferredSide(side)}
                  className={`min-h-[52px] px-3 py-2 rounded-xl border text-left transition-colors ${
                    active
                      ? 'bg-[#262138] border-[#E8A449] text-[#F5EFE6]'
                      : 'bg-[#13111B] border-[#FFE8C8]/10 text-[#B5ABA0] hover:text-[#F5EFE6]'
                  }`}
                >
                  <div className="text-xs font-bold">{label}</div>
                  <div className="text-[11px] text-[#9A9086] leading-tight mt-0.5">{sub}</div>
                </button>
              );
            })}
          </div>

          <div className="rounded-xl bg-[#13111B] px-3 py-2.5 flex items-center gap-2.5">
            <RacketThumbnail style={preview.racketStyle} size={38} />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-[#F5EFE6] truncate">
                {preview.racketName}
              </div>
              <p className="text-[11px] text-[#B5ABA0] leading-snug mt-0.5">
                {preview.synergySummary}
              </p>
            </div>
          </div>
        </section>

        {/* 3 Candidate Doubles Partners */}
        <section className="flex flex-col gap-2">
          <div className="flex items-center justify-between px-0.5">
            <div className="flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[#E8A449]" aria-hidden="true" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#F5EFE6]">
                Doubles Partners (3 Candidates)
              </h2>
            </div>
            <span className="text-[11px] text-[#9A9086]">Tap to pair</span>
          </div>

          {partners.map((partner) => {
            const isSelected = state.selectedPartnerId === partner.id;
            const chem = state.partnerChemistry[partner.id] ?? partner.baseChemistry;
            const naturalMatch = partner.preferredSide !== state.preferredSide;

            return (
              <div
                key={partner.id}
                data-testid={`partner-card-${partner.id}`}
                className={`rounded-2xl p-3 border flex flex-col gap-2 transition-colors ${
                  isSelected
                    ? 'bg-[#221E33] border-[#E8A449]/60'
                    : 'bg-[#181524] border-[#FFE8C8]/10'
                }`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <NpcPortrait portraitKey={partner.portraitKey} alt={partner.name} size={46} />
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#F5EFE6] truncate">
                        {partner.name}{' '}
                        <span className="text-xs font-normal text-[#B5ABA0]">
                          &ldquo;{partner.nickname}&rdquo;
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                        <ArchetypeBadge archetype={partner.archetype} compact />
                        <span className="text-[11px] text-[#B5ABA0]">
                          Prefers {partner.preferredSide === 'left' ? 'Left (Revés)' : 'Right (Drive)'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {isSelected ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#62BF94] shrink-0 pt-1">
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Paired</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => cmdSelectPartner(partner.id)}
                      className="min-h-[40px] px-3 rounded-xl bg-[#29243C] hover:bg-[#E8A449] hover:text-[#14131A] text-xs font-bold text-[#F5EFE6] shrink-0 transition-colors"
                    >
                      Pair Up
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between text-[11px] font-mono-nums bg-[#12101A] rounded-lg px-2.5 py-1.5">
                  <span className="text-[#D4C9BC]">
                    PWR {partner.axes.power} · AGI {partner.axes.agility} · CTL {partner.axes.control}
                  </span>
                  <span className={naturalMatch ? 'text-[#62BF94]' : 'text-[#E8A449]'}>
                    Chem {chem}/100
                  </span>
                </div>

                <p className="text-xs text-[#C6BCB0] leading-snug">{partner.bio}</p>
                <div className="text-[11px] text-[#9A9086] leading-snug">
                  <span className="text-[#62BF94] font-semibold">Strengths:</span>{' '}
                  {partner.strengths.join(', ')} ·{' '}
                  <span className="text-[#E37A74] font-semibold">Watch:</span>{' '}
                  {partner.weaknesses[0]}
                </div>
              </div>
            );
          })}
        </section>
      </div>
    </div>
  );
}
