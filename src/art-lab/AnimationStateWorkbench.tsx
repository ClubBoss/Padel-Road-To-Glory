import { useEffect, useState } from 'react';
import { Pause, Play, Crosshair } from 'lucide-react';
import {
  ANIMATION_STATES,
  assetUrl,
  INDEPENDENT_ASSETS,
  RIG_CANVAS,
  type AthleteAnimState,
} from './rigTypes';

export function AnimationStateWorkbench() {
  const [activeState, setActiveState] = useState<AthleteAnimState>('swing');
  const [playing, setPlaying] = useState(true);
  const [showPivotLine, setShowPivotLine] = useState(true);
  const [tickPhase, setTickPhase] = useState(0);

  const currentSpec =
    ANIMATION_STATES.find((s) => s.id === activeState) ?? ANIMATION_STATES[0];

  // Smooth compositor-friendly phase driver for live breathing / split-step / swing motion preview
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    const start = performance.now();
    const step = (now: number) => {
      const elapsed = now - start;
      const period = currentSpec.id === 'swing' ? 1200 : currentSpec.cycleMs;
      setTickPhase((elapsed % period) / period);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [playing, currentSpec.cycleMs, currentSpec.id]);

  // Compute subtle grounded animation transform around feet pivot (256, 616)
  const getMotionTransform = () => {
    if (!playing) return 'translate3d(0, 0, 0) scale(1, 1)';
    const wave = Math.sin(tickPhase * Math.PI * 2);
    if (activeState === 'idle') {
      const sy = 1 + wave * 0.012;
      return `scale(${(1 - wave * 0.006).toFixed(4)}, ${sy.toFixed(4)})`;
    }
    if (activeState === 'ready') {
      const bounce = Math.abs(wave);
      return `translate3d(0, ${(-bounce * 5).toFixed(1)}px, 0) scale(${(1 + (1 - bounce) * 0.018).toFixed(4)}, ${(1 - (1 - bounce) * 0.022).toFixed(4)})`;
    }
    if (activeState === 'swing') {
      // Quick explosive drive at phase 0.2..0.55 then crisp reset
      const drive = tickPhase > 0.2 && tickPhase < 0.55 ? Math.sin(((tickPhase - 0.2) / 0.35) * Math.PI) : 0;
      return `translate3d(${(drive * 14).toFixed(1)}px, ${(-drive * 4).toFixed(1)}px, 0) rotate(${(drive * 2.5).toFixed(2)}deg)`;
    }
    if (activeState === 'victory') {
      const hop = Math.max(0, wave);
      return `translate3d(0, ${(-hop * 10).toFixed(1)}px, 0) scale(${(1 - hop * 0.01).toFixed(4)}, ${(1 + hop * 0.02).toFixed(4)})`;
    }
    // defeat: slow deep exhale
    const sy = 1 + wave * 0.016;
    return `scale(1, ${sy.toFixed(4)})`;
  };

  const swingContactActive = activeState === 'swing' && playing && tickPhase > 0.28 && tickPhase < 0.52;

  return (
    <div className="space-y-7">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#F4D096]/15">
        <div className="max-w-3xl">
          <p className="text-xs text-[#F4C87A] font-medium">
            Direction B · Complete 5-State Core Cycle · Normalized Ground Pivot (256, 616)
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#FDF3E3] tracking-tight mt-1">
            Idle, Ready, Swing, Victory &amp; Defeat States
          </h2>
          <p className="text-sm text-[#B7C3C5] mt-1.5 leading-relaxed">
            Every key state preserves Alex’s facial identity, silhouette proportions, and feet baseline so transitions between Home idle, court split-step, forehand swing, and post-match celebration never pop or drift.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="min-h-[42px] px-4 rounded-lg bg-[#E8A449] hover:bg-[#F3B55A] text-[#111B21] text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            {playing ? (
              <>
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Pause Motion</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Play Motion</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowPivotLine((v) => !v)}
            className={`min-h-[42px] px-3.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
              showPivotLine
                ? 'bg-[#21333B] border-[#E8A449] text-[#F4C87A]'
                : 'bg-[#18252C] border-[#F4D096]/20 text-[#B7C3C5]'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Ground Pivot</span>
          </button>
        </div>
      </div>

      {/* State Selector Strip */}
      <div className="flex flex-wrap items-center gap-2">
        {ANIMATION_STATES.map((st) => (
          <button
            key={st.id}
            type="button"
            onClick={() => setActiveState(st.id)}
            className={`min-h-[42px] px-4 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              activeState === st.id
                ? 'bg-[#E8A449] border-[#E8A449] text-[#111B21]'
                : 'bg-[#18252C] border-[#F4D096]/15 text-[#B7C3C5] hover:text-[#FDF3E3]'
            }`}
          >
            {st.label}
          </button>
        ))}
      </div>

      {/* Interactive Live Stage + Technical State Contract */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 bg-[#18252C] border border-[#F4D096]/15 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#FDF3E3]">
              Active State: {currentSpec.label}
            </span>
            <span className="font-mono-nums text-[#B7C3C5]">
              {currentSpec.loop ? `Loop · ${currentSpec.cycleMs}ms` : `One-Shot · ${currentSpec.cycleMs}ms`}
            </span>
          </div>

          <div className="relative rounded-xl overflow-hidden border border-[#F4D096]/12 bg-[radial-gradient(circle_at_50%_35%,#243841_0%,#0E171C_76%)] min-h-[360px] flex items-center justify-center p-5">
            <div className="relative aspect-[512/640] h-[330px] sm:h-[360px]">
              {/* Ground Shadow anchored at (256, 616) */}
              <div
                aria-hidden="true"
                className="absolute bottom-[2.5%] left-1/2 -translate-x-1/2 w-[54%] h-[6%] rounded-full bg-black/50 blur-[3px]"
              />

              <img
                src={assetUrl(currentSpec.asset)}
                alt={`Alex ${currentSpec.label} state`}
                referrerPolicy="no-referrer"
                style={{
                  transformOrigin: `${(RIG_CANVAS.groundPivotX / RIG_CANVAS.width) * 100}% ${(RIG_CANVAS.groundPivotY / RIG_CANVAS.height) * 100}%`,
                  transform: getMotionTransform(),
                }}
                className="w-full h-full object-contain will-change-transform"
              />

              {/* Swing impact ball burst indicator */}
              {swingContactActive && (
                <img
                  src={assetUrl(INDEPENDENT_ASSETS.matchLod.padelBall)}
                  alt="Swing contact ball"
                  referrerPolicy="no-referrer"
                  className="absolute right-[4%] top-[24%] w-6 h-6 object-contain drop-shadow-[0_0_10px_rgba(229,255,46,0.95)]"
                />
              )}

              {showPivotLine && (
                <svg
                  viewBox="0 0 512 640"
                  className="absolute inset-0 w-full h-full pointer-events-none"
                  aria-hidden="true"
                >
                  <line
                    x1="48"
                    y1={RIG_CANVAS.groundPivotY}
                    x2="464"
                    y2={RIG_CANVAS.groundPivotY}
                    stroke="#57C492"
                    strokeWidth="2"
                    strokeDasharray="6 4"
                  />
                  <circle cx={RIG_CANVAS.groundPivotX} cy={RIG_CANVAS.groundPivotY} r="6" fill="#57C492" />
                </svg>
              )}
            </div>
          </div>

          <div className="text-xs text-[#B7C3C5] leading-relaxed">
            <span className="text-[#F4C87A] font-semibold">{currentSpec.context}: </span>
            {currentSpec.notes}
          </div>
        </div>

        {/* Right: TypeScript Animation & Rig Interface Spec */}
        <div className="lg:col-span-6 bg-[#18252C] border border-[#F4D096]/15 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#FDF3E3]">
              Production Animation &amp; Rig Interface
            </h3>
            <span className="text-xs font-mono-nums text-[#F4C87A]">manifest.json v2.0</span>
          </div>

          <pre className="rounded-xl bg-[#0B1217] border border-[#F4D096]/12 p-4 text-[11px] leading-relaxed font-mono-nums text-[#FDF3E3]/90 overflow-x-auto">
{`export type LodTier = 'detailed' | 'match';
export type AthleteAnimState =
  | 'idle' | 'ready' | 'swing' | 'victory' | 'defeat';

export interface AthleteRigDescriptor {
  characterId: 'alex' | 'sofia' | 'dario' | 'valeria';
  canvas: { width: 512; height: 640 };
  groundPivot: { x: 256; y: 616 };
  lodSwitchPx: 110; // >=110px Detailed, <110px Match-LOD
  loadout: {
    outfitId: 'club_teal' | 'pro_terracotta';
    racketId: 'obsidian_teardrop' | 'crimson_diamond';
    footwearId: 'club_white_teal' | 'pro_obsidian_gold';
    accessories: Array<'wristband' | 'headband'>;
  };
  state: AthleteAnimState;
}`}
          </pre>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl bg-[#0E171C] border border-[#F4D096]/12 p-3">
              <div className="text-[#F4C87A] font-semibold">State Transition Budget</div>
              <p className="text-[#B7C3C5] mt-1">
                5 core key states cover 90% of Home, Workshop, and Rally loops with compositor squash/stretch breathing and socketed racket swing arcs.
              </p>
            </div>
            <div className="rounded-xl bg-[#0E171C] border border-[#F4D096]/12 p-3">
              <div className="text-[#57C492] font-semibold">Zero Feet Drift</div>
              <p className="text-[#B7C3C5] mt-1">
                Every state shares exact ground pivot (256, 616) inside 512×640 bounds, eliminating per-state Y-offset hacks in Phaser or DOM views.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* All 5 States Filmstrip Side-by-Side */}
      <div className="space-y-3">
        <h3 className="font-display text-xl font-semibold text-[#FDF3E3]">
          All 5 Core States Filmstrip (Baseline-Aligned)
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {ANIMATION_STATES.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setActiveState(st.id)}
              className={`bg-[#18252C] rounded-2xl border p-3 text-left transition-colors ${
                activeState === st.id
                  ? 'border-[#E8A449] bg-[#21333B]'
                  : 'border-[#F4D096]/15 hover:border-[#E8A449]/50'
              }`}
            >
              <div className="rounded-xl bg-[#0E171C] p-2 h-[185px] flex items-end justify-center relative overflow-hidden">
                <img
                  src={assetUrl(st.asset)}
                  alt={`Alex ${st.label}`}
                  referrerPolicy="no-referrer"
                  className="h-full w-auto object-contain"
                />
              </div>
              <div className="mt-2.5 flex items-baseline justify-between gap-2">
                <span className="text-xs font-semibold text-[#FDF3E3]">{st.label}</span>
                <span className="text-[10px] font-mono-nums text-[#B7C3C5]">{st.cycleMs}ms</span>
              </div>
              <div className="text-[11px] text-[#B7C3C5] truncate mt-0.5">{st.context}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
