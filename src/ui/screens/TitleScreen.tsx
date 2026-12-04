import { ArrowRight, Play } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useGameStore } from '../../application/store/gameStore';
import { BACKGROUNDS_CATALOG } from '../../content/catalogs/gameCatalog';
import { formatCashCents } from '../../core/economy/ledger';
import type { BackgroundId } from '../../core/types';
import { NpcPortrait } from '../components/NpcPortrait';
import { RacketThumbnail } from '../components/RacketThumbnail';

const BG_ORDER: BackgroundId[] = ['cafe_runner', 'club_intern', 'weekend_recreational'];

export function TitleScreen() {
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
    <main className="min-h-[100dvh] w-full bg-[#14131A] text-[#F5EFE6] flex justify-center">
      <div className="w-full max-w-[460px] min-h-[100dvh] px-4 py-4 flex flex-col justify-center gap-4">
        {/* Hero Crest */}
        <header className="flex flex-col items-center text-center gap-2">
          <div className="flex items-center gap-2.5">
            <RacketThumbnail style="balanced_hybrid" size={44} />
            <NpcPortrait portraitKey="portrait_hero" alt="Athlete" size={44} />
            <RacketThumbnail style="light_control" size={44} />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#E8A449]">
              Cozy Pixel Sports RPG
            </p>
            <h1 className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-[#F5EFE6] leading-tight mt-0.5">
              Padel: Road to Glory
            </h1>
            <p className="text-xs text-[#C6BCB0] mt-1">
              Start as nobody. Train your way. Become a champion.
            </p>
          </div>
        </header>

        {/* Starter Background Selector or Continue Card */}
        {hasSavedCareer ? (
          <section className="rounded-2xl bg-[#1C1929] border border-[#FFE8C8]/15 p-4 flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <NpcPortrait portraitKey="portrait_hero" alt={savedName} size={48} />
              <div className="min-w-0">
                <div className="text-sm font-bold text-[#F5EFE6] truncate">{savedName}</div>
                <div className="text-xs text-[#B5ABA0]">Career Level {savedLevel} · Local Save Ready</div>
              </div>
            </div>
            <button
              type="button"
              data-start="true"
              onClick={cmdContinueCareer}
              className="w-full min-h-[48px] px-4 rounded-xl bg-[#E8A449] hover:bg-[#F2B560] text-[#14131A] text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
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
                className="text-[11px] font-semibold uppercase tracking-wider text-[#B5ABA0]"
              >
                Athlete Name
              </label>
              <input
                id="athlete-name-input"
                type="text"
                maxLength={18}
                value={athleteName}
                onChange={(e) => setAthleteName(e.target.value)}
                className="w-40 min-h-[36px] px-3 rounded-lg bg-[#1D1A2B] border border-[#FFE8C8]/16 text-xs font-semibold text-[#F5EFE6] focus:outline-none focus:border-[#E8A449]"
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
                    className={`w-full px-3 py-2 rounded-xl border text-left transition-colors ${
                      checked
                        ? 'bg-[#252038] border-[#E8A449] text-[#F5EFE6]'
                        : 'bg-[#1A1726] border-[#FFE8C8]/10 text-[#D4C9BC] hover:bg-[#211D30]'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-bold text-[#F5EFE6] truncate">{bg.name}</span>
                      <span className="text-xs font-mono-nums font-bold text-[#E8A449] shrink-0">
                        {formatCashCents(bg.startingCashCents)}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono-nums text-[#62BF94] mt-0.5">
                      {bonusStr}
                    </div>
                    <p className="text-[11px] text-[#A89E94] leading-snug mt-0.5 line-clamp-1">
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
              className="w-full min-h-[48px] px-4 rounded-xl bg-[#E8A449] hover:bg-[#F2B560] active:scale-[0.99] text-[#14131A] text-sm font-bold inline-flex items-center justify-center gap-2 transition-all"
            >
              <span>Begin Career</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </section>
        )}

        <footer className="text-center text-[11px] text-[#8E857B] pt-1">
          Local-first career RPG · Power, Agility &amp; Control · No stat decay
        </footer>
      </div>
    </main>
  );
}
