import { AlertTriangle, Award, RefreshCw, Sparkles, X } from 'lucide-react';
import { lazy, Suspense, useEffect, useLayoutEffect, useState } from 'react';
import { installGlobalErrorDiagnostics } from './adapters/diagnostics/localDiagnostics';
import { useGameStore } from './application/store/gameStore';
import { ActiveActivityBar } from './ui/components/ActiveActivityBar';
import { BottomNav } from './ui/components/BottomNav';
import { ProfileSettingsSheet } from './ui/components/ProfileSettingsSheet';
import { TopStatusBar } from './ui/components/TopStatusBar';
import { ConditionSheet } from './ui/components/home/ConditionSheet';
import { CharacterScreen } from './ui/screens/CharacterScreen';
import { HomeScreen } from './ui/screens/HomeScreen';
import { TitleScreen } from './ui/screens/TitleScreen';
import { WorldScreen } from './ui/screens/WorldScreen';
import { V9bVisualProvider } from './experimental/v9b/v9bVisualContext';
import { V9bExperimentBar } from './experimental/v9b/V9bExperimentBar';

const CourtScreen = lazy(() =>
  import('./ui/screens/CareerScreen').then((m) => ({ default: m.CareerScreen })),
);
const ComparisonLabView = lazy(() =>
  import('./experimental/w181/ComparisonLabView').then((m) => ({ default: m.ComparisonLabView })),
);

const DeltaView = lazy(() =>
  import('./experimental/w19/DeltaView').then((m) => ({ default: m.DeltaView })),
);
const ArtLabApp = lazy(() =>
  import('./art-lab/ArtLabApp').then((m) => ({ default: m.ArtLabApp })),
);

export function App() {
  const params = new URLSearchParams(window.location.search);
  const modeParam = params.get('mode');
  const [showArtLab, setShowArtLab] = useState(modeParam === 'artlab');

  if (showArtLab) {
    return (
      <Suspense fallback={<p className="p-4 text-center" role="status">Loading Art Lab II…</p>}>
        <ArtLabApp onOpenExistingGame={() => setShowArtLab(false)} />
      </Suspense>
    );
  }

  if (modeParam === 'canonical') {
    return <CanonicalApp />;
  }

  const isDeltaPath = window.location.pathname.replace(/\/$/, '') === '/delta';
  return (
    <V9bVisualProvider defaultMode="unified_a">
      <div className="min-h-[100dvh] w-full bg-[var(--padel-backdrop)]">
        <V9bExperimentBar onOpenArtLab={() => setShowArtLab(true)} />
        <Suspense fallback={<p className="p-4 text-center" role="status">Opening your padel career…</p>}>
          <DeltaView
            onBack={() => window.location.assign('/?mode=canonical')}
            playerEntry
            defaultVariantSearch={isDeltaPath ? '' : '?v8d=1'}
          />
        </Suspense>
      </div>
    </V9bVisualProvider>
  );
}

function CanonicalApp() {
  const initialized = useGameStore((s) => s.initialized);
  const careerStarted = useGameStore((s) => s.state.careerStarted);
  const activeTab = useGameStore((s) => s.activeTab);
  const textScale = useGameStore((s) => s.state.settings.textScale);
  const futureSchemaLocked = useGameStore((s) => s.futureSchemaLocked);
  const multiTabConflict = useGameStore((s) => s.multiTabConflict);
  const storageNotice = useGameStore((s) => s.storageNotice);
  const toasts = useGameStore((s) => s.toasts);
  const celebration = useGameStore((s) => s.celebration);
  const dismissCelebration = useGameStore((s) => s.dismissCelebration);
  const boot = useGameStore((s) => s.boot);
  const reloadFromStorage = useGameStore((s) => s.reloadFromStorage);

  const [profileOpen, setProfileOpen] = useState(false);
  const [conditionOpen, setConditionOpen] = useState(false);
  const [labOpen, setLabOpen] = useState(false);

  useEffect(() => {
    installGlobalErrorDiagnostics();
    void boot();
  }, [boot]);

  useEffect(() => {
    document.body.dataset.state = careerStarted ? 'playing' : 'title';
  }, [careerStarted]);

  useEffect(() => {
    document.documentElement.style.fontSize = textScale === 'large' ? '112%' : '';
    return () => {
      document.documentElement.style.fontSize = '';
    };
  }, [textScale]);

  useLayoutEffect(() => {
    if (careerStarted) window.scrollTo({ top: 0, behavior: 'instant' });
  }, [activeTab, careerStarted]);

  if (!initialized) {
    return (
      <div className="min-h-[100dvh] bg-[var(--padel-ink)] text-[var(--padel-paper)] flex items-center justify-center text-sm">
        Loading Padel: Road to Glory...
      </div>
    );
  }

  if (labOpen) {
    return (
      <Suspense
        fallback={
          <div className="min-h-[100dvh] bg-[var(--padel-ink)] text-[var(--padel-paper)] flex items-center justify-center text-sm">
            Opening W18.1 Comparison Sandbox...
          </div>
        }
      >
        <ComparisonLabView onExit={() => setLabOpen(false)} />
      </Suspense>
    );
  }

  if (!careerStarted) {
    return <TitleScreen onOpenCompareLab={() => setLabOpen(true)} />;
  }

  return (
    <div className="min-h-[100dvh] w-full bg-[var(--padel-backdrop)] text-[var(--padel-paper)] flex justify-center">
      <div className="w-full max-w-[460px] min-h-[100dvh] bg-[var(--padel-ink)] flex flex-col relative shadow-[0_0_60px_rgba(0,0,0,0.65)]">
        <TopStatusBar
          onOpenProfile={() => setProfileOpen(true)}
          onOpenCondition={() => setConditionOpen(true)}
        />

        {activeTab !== 'home' && <ActiveActivityBar />}

        {/* Read-Only Safety Banner (Future Schema or Cross-Tab Conflict) */}
        {(futureSchemaLocked || multiTabConflict) && storageNotice && (
          <div
            role="alert"
            className="bg-[#2D1D22] border-b border-[#E37A74]/40 px-3 py-2 flex items-center justify-between gap-2 text-xs"
          >
            <div className="flex items-center gap-2 min-w-0">
              <AlertTriangle className="w-4 h-4 text-[#E37A74] shrink-0" aria-hidden="true" />
              <span className="text-[#F5EFE6] leading-snug">{storageNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => void reloadFromStorage()}
              className="min-h-[36px] px-2.5 rounded-lg bg-[#E8A449] text-[#14131A] text-xs font-bold inline-flex items-center gap-1 shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reload</span>
            </button>
          </div>
        )}

        {/* Non-Blocking Career Milestone Celebration Banner */}
        {celebration && (
          <div
            role="status"
            aria-live="polite"
            data-testid="career-celebration"
            className={`celebration-banner fixed top-[60px] left-1/2 -translate-x-1/2 z-50 w-[calc(100%-24px)] max-w-[436px] rounded-xl px-3 py-2.5 shadow-[0_12px_28px_rgba(0,0,0,0.55)] border flex items-center gap-2.5 ${
              celebration.tone === 'emerald'
                ? 'bg-[#132B23] border-[#62BF94]/70 text-[#F5EFE6]'
                : celebration.tone === 'sky'
                  ? 'bg-[#142333] border-[#7AB8EC]/70 text-[#F5EFE6]'
                  : 'bg-[#282115] border-[#E8A449]/75 text-[#F5EFE6]'
            }`}
          >
            <span
              className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                celebration.tone === 'emerald'
                  ? 'bg-[#62BF94]/20 text-[#62BF94]'
                  : celebration.tone === 'sky'
                    ? 'bg-[#7AB8EC]/20 text-[#7AB8EC]'
                    : 'bg-[#E8A449]/20 text-[#E8A449]'
              }`}
            >
              {celebration.tone === 'gold' ? (
                <Award className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Sparkles className="w-4 h-4" aria-hidden="true" />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#F7D496]">
                {celebration.badge}
              </div>
              <div className="text-xs font-bold text-[#FFF7E6] truncate">{celebration.title}</div>
              <div className="text-[11px] text-[#D8C1AC] leading-snug truncate">
                {celebration.detail}
              </div>
            </div>
            <button
              type="button"
              onClick={dismissCelebration}
              aria-label="Dismiss milestone notice"
              className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-[#C6BCB0] hover:text-[#FFF7E6] shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}

        <main className="flex-1 flex flex-col min-h-0">
          {activeTab === 'home' && <HomeScreen />}
          {activeTab === 'town' && <WorldScreen />}
          {activeTab === 'court' && (
            <Suspense
              fallback={
                <div className="p-6 text-center text-xs text-[#B5ABA0]">
                  Opening Municipal Court 2...
                </div>
              }
            >
              <CourtScreen />
            </Suspense>
          )}
          {activeTab === 'athlete' && <CharacterScreen />}
        </main>

        <BottomNav />

        {/* Global Sheets */}
        <ConditionSheet open={conditionOpen} onClose={() => setConditionOpen(false)} />
        <ProfileSettingsSheet
          open={profileOpen}
          onClose={() => setProfileOpen(false)}
          onOpenCompareLab={() => {
            setProfileOpen(false);
            setLabOpen(true);
          }}
        />

        {/* Subtle Non-Blocking Compact Toast (compact width, never blocks top badges or match header) */}
        {toasts.length > 0 && !celebration && (
          <div
            aria-live="polite"
            className="pointer-events-none fixed bottom-[72px] left-1/2 -translate-x-1/2 z-40 max-w-[calc(100%-32px)] flex flex-col items-center gap-1"
          >
            {toasts.slice(-1).map((toast) => (
              <div
                key={toast.id}
                className={`rounded-xl px-3 py-1.5 text-[11px] font-semibold shadow-lg border backdrop-blur-sm ${
                  toast.tone === 'error'
                    ? 'bg-[#2C1A20]/92 border-[#E37A74]/55 text-[#F5EFE6]'
                    : toast.tone === 'warn'
                      ? 'bg-[#2A2218]/92 border-[#E8A449]/50 text-[#F5EFE6]'
                      : toast.tone === 'success'
                        ? 'bg-[#172620]/92 border-[#4EA87E]/50 text-[#F5EFE6]'
                        : 'bg-[#1A1C28]/92 border-[#FFE8C8]/20 text-[#F5EFE6]'
                }`}
              >
                {toast.text}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
