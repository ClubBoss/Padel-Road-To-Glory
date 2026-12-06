import { ArrowRight, Play } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useGameStore } from '../../application/store/gameStore';
import { BACKGROUNDS_CATALOG } from '../../content/catalogs/gameCatalog';
import { formatCashCents } from '../../core/economy/ledger';
import type { BackgroundId } from '../../core/types';
import { NpcPortrait } from '../components/NpcPortrait';

const BG_ORDER: BackgroundId[] = ['cafe_runner', 'club_intern', 'weekend_recreational'];

export function TitleScreen({ onOpenCompareLab }: { onOpenCompareLab?: () => void } = {}) {
  const hasSavedCareer = useGameStore((s) => s.hasSavedCareer);
  const savedName = useGameStore((s) => s.state.athleteName);
  const savedLevel = useGameStore((s) => s.state.careerLevel);
  const cmdStartCareer = useGameStore((s) => s.cmdStartCareer);
  const cmdContinueCareer = useGameStore((s) => s.cmdContinueCareer);

  const [selectedBg, setSelectedBg] = useState<BackgroundId>('cafe_runner');
  const [athleteName, setAthleteName] = useState('Alex');

  const handleBegin = () => {
    if (hasSavedCareer) {
      cmdContinueCareer();
    } else {
      cmdStartCareer(selectedBg, athleteName);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement instanceof HTMLInputElement) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleBegin();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <main className="min-h-[100dvh] w-full bg-[var(--padel-backdrop)] text-[var(--padel-paper)] flex justify-center">
      <div className="w-full max-w-[460px] min-h-[100dvh] bg-[var(--padel-ink)] px-4 py-4 flex flex-col justify-center gap-4 shadow-[0_0_60px_rgba(0,0,0,0.6)]">
        {/* Hero Crest */}
        <header className="flex flex-col items-center text-center gap-2">
          <div className="title-neighborhood" aria-hidden="true" />
          <div>
            <h1 className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-[var(--padel-paper)] leading-tight mt-0.5">
              Padel: Road to Glory
            </h1>
            <p className="text-xs text-[var(--padel-muted)] mt-1">
              Start as nobody. Train your way. Become a champion.
            </p>
          </div>
        </header>

        {/* Starter Background Selector or Continue Card */}
        {hasSavedCareer ? (
          <section className="rounded-2xl padel-panel border p-4 flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <NpcPortrait portraitKey="portrait_hero" alt={savedName} size={48} />
              <div className="min-w-0">
                <div className="text-sm font-bold text-[var(--padel-paper)] truncate">{savedName}</div>
                <div className="text-xs text-[var(--padel-muted)]">Career Level {savedLevel} · Local Save Ready</div>
              </div>
            </div>
            <button
              type="button"
              data-start="true"
              onClick={cmdContinueCareer}
              className="w-full min-h-[48px] px-4 rounded-xl padel-cta-gold text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-all active:translate-y-[1px]"
            >
              <Play className="w-4 h-4" aria-hidden="true" />
              <span>Continue Career</span>
            </button>
          </section>
        ) : (
          <section className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="athlete-name-input"
                className="text-[11px] font-semibold uppercase tracking-wider text-[var(--padel-muted)]"
              >
                Athlete Name
              </label>
              <input
                id="athlete-name-input"
                type="text"
                maxLength={18}
                value={athleteName}
                onChange={(e) => setAthleteName(e.target.value)}
                className="w-40 min-h-[44px] px-3 rounded-lg padel-control text-xs font-semibold text-[var(--padel-paper)] focus:outline-none focus:border-[var(--padel-sand)]"
              />
            </div>

            <div
              role="radiogroup"
              aria-label="Choose starter background"
              className="flex flex-col gap-1.5"
            >
              {BG_ORDER.map((bgId) => {
                const bg = BACKGROUNDS_CATALOG[bgId];
                const checked = selectedBg === bgId;
                const bonusStr = Object.entries(bg.axisBonuses)
                  .map(([k, v]) => `+${v} ${k.charAt(0).toUpperCase() + k.slice(1)}`)
                  .join(' · ');
                return (
                  <button
                    key={bg.id}
                    type="button"
                    role="radio"
                    aria-checked={checked}
                    onClick={() => setSelectedBg(bg.id)}
                    className={`w-full min-h-[44px] px-3 py-2 rounded-xl padel-control text-left ${
                      checked ? 'ring-1 ring-[var(--padel-sand)]/50' : ''
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-bold text-[var(--padel-paper)] truncate">{bg.name}</span>
                      <span className="text-xs font-mono-nums font-bold text-[#E8A449] shrink-0">
                        {formatCashCents(bg.startingCashCents)}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono-nums text-[#62BF94] mt-0.5">
                      {bonusStr}
                    </div>
                    <p className="text-[11px] text-[var(--padel-muted)] leading-snug mt-0.5 line-clamp-1">
                      {bg.tagline}
                    </p>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              data-start="true"
              onClick={() => cmdStartCareer(selectedBg, athleteName)}
              className="w-full min-h-[48px] px-4 rounded-xl padel-cta-gold active:translate-y-[1px] text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-all"
            >
              <span>Begin Career</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </section>
        )}

        <footer className="flex flex-col items-center gap-2 text-center text-[11px] text-[var(--padel-muted)]/75 pt-1">
          <span>Career saves on this device</span>
          {onOpenCompareLab && (
            <button
              type="button"
              data-testid="open-w181-compare-lab"
              onClick={onOpenCompareLab}
              className="min-h-[36px] px-3 rounded-lg border border-[var(--padel-line-soft)] text-[11px] font-semibold text-[var(--padel-muted)] hover:text-[var(--padel-paper)] hover:border-[var(--padel-sand)]/50 transition-colors"
            >
              Compare Variants (W19 Delta Sandbox)
            </button>
          )}
        </footer>
      </div>
    </main>
  );
}
