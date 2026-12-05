import { AlertTriangle, RefreshCw } from 'lucide-react';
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

const CourtScreen = lazy(() =>
  import('./ui/screens/CareerScreen').then((m) => ({ default: m.CareerScreen })),
);

export function App() {
  const initialized = useGameStore((s) => s.initialized);
  const careerStarted = useGameStore((s) => s.state.careerStarted);
  const activeTab = useGameStore((s) => s.activeTab);
  const textScale = useGameStore((s) => s.state.settings.textScale);
  const futureSchemaLocked = useGameStore((s) => s.futureSchemaLocked);
  const multiTabConflict = useGameStore((s) => s.multiTabConflict);
  const storageNotice = useGameStore((s) => s.storageNotice);
  const toasts = useGameStore((s) => s.toasts);
  const boot = useGameStore((s) => s.boot);
  const reloadFromStorage = useGameStore((s) => s.reloadFromStorage);

  const [profileOpen, setProfileOpen] = useState(false);
  const [conditionOpen, setConditionOpen] = useState(false);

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
      <div className="min-h-[100dvh] bg-[#14131A] text-[#F5EFE6] flex items-center justify-center text-sm">
        Loading Padel: Road to Glory...
      </div>
    );
  }

  if (!careerStarted) {
    return <TitleScreen />;
  }

  return (
    <div className="min-h-[100dvh] w-full bg-[#0E0D13] text-[#F5EFE6] flex justify-center">
      <div className="w-full max-w-[460px] min-h-[100dvh] bg-[#14131A] flex flex-col relative shadow-[0_0_60px_rgba(0,0,0,0.65)]">
        <TopStatusBar
          onOpenProfile={() => setProfileOpen(true)}
          onOpenCondition={() => setConditionOpen(true)}
        />

        {activeTab !== 'home' && <ActiveActivityBar /> }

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
        <ProfileSettingsSheet open={profileOpen} onClose={() => setProfileOpen(false)} />

        {/* Subtle Non-Blocking Toasts */}
        {toasts.length > 0 && (
          <div
            aria-live="polite"
            className="pointer-events-none fixed bottom-20 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-24px)] max-w-[436px] flex flex-col gap-1.5"
          >
            {toasts.map((toast) => (
              <div
                key={toast.id}
                className={`rounded-xl px-3 py-2 text-xs font-semibold shadow-lg border ${
                  toast.tone === 'error'
                    ? 'bg-[#2C1A20] border-[#E37A74]/50 text-[#F5EFE6]'
                    : toast.tone === 'warn'
                      ? 'bg-[#2A2218] border-[#E8A449]/45 text-[#F5EFE6]'
                      : toast.tone === 'success'
                        ? 'bg-[#172620] border-[#4EA87E]/45 text-[#F5EFE6]'
                        : 'bg-[#1F1C2E] border-[#FFE8C8]/16 text-[#F5EFE6]'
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
