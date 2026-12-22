import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { NetStep } from '../../core/match/netRally';
import type { PracticeMatch } from '../../core/match/practiceMatch';
import type { RallyPair } from '../../core/match/rallyTrace';
import {
  buildEquipmentCoverageReport,
  type EquipmentLoadout,
  type RenderedContactTelemetry,
} from './contract';
import {
  computeCourtStageRect,
  getCourtCalibration,
  type CourtFramingMode,
} from './courtProjection';
import { buildLiveNativeMatchFrame, getStrokeContactPhase } from './nativeMatchAdapter';
import { PadelMatchRenderer } from './PadelMatchRenderer';
import { loadPadelSpritePack, type PadelSpritePack } from './spriteAtlas';

export interface IntegratedMatchStageProps {
  readonly match: PracticeMatch;
  readonly pointIndex: number;
  readonly strokeIndex: number;
  readonly phaseRef: { current: number };
  readonly holding: boolean;
  readonly playing: boolean;
  readonly reducedMotion: boolean;
  readonly framing: CourtFramingMode;
  readonly heroEquipment: EquipmentLoadout;
  readonly netPossession?: RallyPair | 'neutral';
  readonly netTransition?: NetStep;
  readonly locale: 'en' | 'ru';
  readonly activeBanner?: {
    readonly title: string;
    readonly detail?: string;
    readonly tone: 'hero' | 'rival' | 'neutral' | 'gold';
  } | null;
  readonly matchDebug: boolean;
  readonly forceLegacy?: boolean;
  readonly legacyFallback: ReactNode;
}

interface RuntimeFrameTiming {
  readonly sampleCount: number;
  readonly meanFps: number;
  readonly medianFrameMs: number;
  readonly p95FrameMs: number;
  readonly maxFrameMs: number;
  readonly framesOver33ms: number;
}

function summarizeRuntimeTiming(deltasMs: ReadonlyArray<number>): RuntimeFrameTiming {
  if (!deltasMs.length) {
    return {
      sampleCount: 0,
      meanFps: 0,
      medianFrameMs: 0,
      p95FrameMs: 0,
      maxFrameMs: 0,
      framesOver33ms: 0,
    };
  }
  const sorted = [...deltasMs].sort((a, b) => a - b);
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  const meanMs = sum / sorted.length;
  const mid = Math.floor(sorted.length / 2);
  const medianFrameMs =
    sorted.length % 2 === 1 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
  const p95Idx = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95));
  const p95FrameMs = sorted[p95Idx]!;
  const maxFrameMs = sorted[sorted.length - 1]!;
  const framesOver33ms = sorted.filter((d) => d > 33.4).length;
  return {
    sampleCount: sorted.length,
    meanFps: Math.round((1000 / Math.max(1, meanMs)) * 10) / 10,
    medianFrameMs: Math.round(medianFrameMs * 100) / 100,
    p95FrameMs: Math.round(p95FrameMs * 100) / 100,
    maxFrameMs: Math.round(maxFrameMs * 100) / 100,
    framesOver33ms,
  };
}

interface DebugTelemetrySummary {
  readonly count: number;
  readonly medianPx: number;
  readonly maxPx: number;
  readonly registeredCount: number;
  readonly approximateCount: number;
  readonly unsupportedCount: number;
  readonly latest: RenderedContactTelemetry | null;
  readonly events: ReadonlyArray<RenderedContactTelemetry>;
}

function summarizeContacts(events: ReadonlyArray<RenderedContactTelemetry>): DebugTelemetrySummary {
  if (!events.length) {
    return {
      count: 0,
      medianPx: 0,
      maxPx: 0,
      registeredCount: 0,
      approximateCount: 0,
      unsupportedCount: 0,
      latest: null,
      events,
    };
  }
  const seps = events.map((e) => e.separationStagePx).sort((a, b) => a - b);
  const mid = Math.floor(seps.length / 2);
  const medianPx =
    seps.length % 2 === 1 ? seps[mid]! : Math.round(((seps[mid - 1]! + seps[mid]!) / 2) * 10) / 10;
  const maxPx = seps[seps.length - 1]!;
  return {
    count: events.length,
    medianPx,
    maxPx,
    registeredCount: events.filter((e) => e.poseStatus === 'registered').length,
    approximateCount: events.filter((e) => e.poseStatus === 'approximate').length,
    unsupportedCount: events.filter((e) => e.poseStatus === 'unsupported').length,
    latest: events[events.length - 1] ?? null,
    events,
  };
}

export function IntegratedMatchStage({
  match,
  pointIndex,
  strokeIndex,
  phaseRef,
  holding,
  playing,
  reducedMotion,
  framing,
  heroEquipment,
  netPossession,
  netTransition,
  locale,
  activeBanner,
  matchDebug,
  forceLegacy = false,
  legacyFallback,
}: IntegratedMatchStageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<PadelMatchRenderer | null>(null);
  const { jersey, wristband, shoes, shorts } = heroEquipment;
  const kitKey = jersey + '/' + wristband + '/' + shorts + '/' + shoes;
  const [loadedKit, setLoadedKit] = useState<{ key: string; pack: PadelSpritePack } | null>(null);
  const pack = loadedKit?.key === kitKey ? loadedKit.pack : null;
  const [fallbackActive, setFallbackActive] = useState<boolean>(forceLegacy);
  const [size, setSize] = useState<{ w: number; h: number }>({ w: 380, h: 480 });
  const strikeLogRef = useRef<Map<string, RenderedContactTelemetry>>(new Map());
  const rafDeltasRef = useRef<number[]>([]);
  const lastRafTsRef = useRef<number | null>(null);
  const lastStrokePhaseRef = useRef<{ key: string; phase: number }>({ key: '', phase: 0 });
  const [debugSummary, setDebugSummary] = useState<DebugTelemetrySummary | null>(null);

  const cal = getCourtCalibration(framing);
  const equipmentReport = useMemo(
    () => buildEquipmentCoverageReport(heroEquipment,pack?.worn??{}),
    [heroEquipment,pack],
  );

  useEffect(() => {
    if (forceLegacy) {
      setFallbackActive(true);
      return;
    }
    let cancelled = false;
    loadPadelSpritePack({ jersey, wristband, shoes, shorts })
      .then((loaded) => {
        if (!cancelled) {
          setLoadedKit({ key: kitKey, pack: loaded });
          setFallbackActive(false);
        }
      })
      .catch(() => {
        if (!cancelled) setFallbackActive(true);
      });
    return () => {
      cancelled = true;
    };
  }, [forceLegacy, jersey, wristband, shoes, shorts, kitKey]);

  useEffect(() => {
    strikeLogRef.current.clear();
    rafDeltasRef.current = [];
    lastRafTsRef.current = null;
    if (matchDebug) {
      setDebugSummary(summarizeContacts([]));
    }
  }, [match.seed, matchDebug]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || fallbackActive) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      const w = Math.max(260, Math.round(rect.width));
      const idealH = Math.round(w / cal.aspectRatio);
      const boundedH = rect.height > 120 ? Math.min(idealH, Math.round(rect.height)) : idealH;
      const h = Math.max(240, boundedH);
      setSize((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
    };

    updateSize();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(updateSize);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, [cal.aspectRatio, fallbackActive]);

  useEffect(() => {
    if (fallbackActive) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      ctx = null;
    }
    if (!ctx) {
      setFallbackActive(true);
      return;
    }

    if (!rendererRef.current) {
      rendererRef.current = new PadelMatchRenderer();
    }
    const renderer = rendererRef.current;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const targetW = Math.round(size.w * dpr);
    const targetH = Math.round(size.h * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const stage = computeCourtStageRect(size.w, size.h, framing);
    let rafId = 0;
    const startTs = performance.now();

    const drawOnce = (now: number, fromRaf: boolean) => {
      if (fromRaf && matchDebug) {
        if (lastRafTsRef.current !== null) {
          const dt = now - lastRafTsRef.current;
          if (dt > 0 && dt < 250) {
            rafDeltasRef.current.push(dt);
            if (rafDeltasRef.current.length > 2400) {
              rafDeltasRef.current.shift();
            }
          }
        }
        lastRafTsRef.current = now;
      }

      const currentPhase = reducedMotion ? (holding ? 0.5 : 0.46) : phaseRef.current;
      const frame = buildLiveNativeMatchFrame({
        match,
        pointIndex,
        strokeIndex,
        phase: currentPhase,
        holding,
        reducedMotion,
        framing,
        heroEquipment,
        netPossession,
        netTransition,
        locale,
      });

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const telemetry = renderer.render(ctx, frame, pack, size.w, size.h, stage, {
        reducedMotion,
        showContactOverlay: matchDebug,
        elapsedSec: (now - startTs) / 1000,
        locale,
      });
      ctx.restore();

      // Detect both in-window strike samples AND exact contactPhase crossings (never misses fast strokes!)
      if (matchDebug && telemetry && !frame.isHoldingPoint) {
        const strokeKey = `${telemetry.pointIndex}:${telemetry.strokeIndex}`;
        const prevState = lastStrokePhaseRef.current;
        const contactPhase = getStrokeContactPhase(telemetry.shot);
        const crossedContact =
          prevState.key === strokeKey &&
          prevState.phase < contactPhase &&
          currentPhase >= contactPhase;
        lastStrokePhaseRef.current = { key: strokeKey, phase: currentPhase };

        if (telemetry.isStrikeEvent || crossedContact) {
          const record: RenderedContactTelemetry = telemetry.isStrikeEvent
            ? telemetry
            : { ...telemetry, isStrikeEvent: true };
          const prev = strikeLogRef.current.get(strokeKey);
          if (!prev || record.separationStagePx < prev.separationStagePx) {
            strikeLogRef.current.set(strokeKey, record);
            const summary = summarizeContacts(Array.from(strikeLogRef.current.values()));
            setDebugSummary(summary);
          }
        }

        if (fromRaf && rafDeltasRef.current.length % 10 === 0) {
          const summary = summarizeContacts(Array.from(strikeLogRef.current.values()));
          (window as unknown as Record<string, unknown>).__INTEGRATED_MATCH_TELEMETRY__ = {
            framing,
            seed: match.seed,
            stageWidthPx: Math.round(stage.width),
            stageHeightPx: Math.round(stage.height),
            playableCourtHeightPct: Math.round((cal.nearY - cal.farY) * 1000) / 10,
            measurementOrigin: 'presentation-derived',
            nativeImpactTimestampRecorded: false,
            equipmentCoverage: equipmentReport,
            runtimeTiming: summarizeRuntimeTiming(rafDeltasRef.current),
            contacts: summary,
          };
        }
      }
    };

    drawOnce(performance.now(), false);

    if (matchDebug && pack?.ready) {
      (window as unknown as Record<string, unknown>).__INTEGRATED_MATCH_DEBUG_AUDIT__ = (
        auditMatch: PracticeMatch,
        auditPointIdx: number,
        auditStrokeIdx: number,
        auditPhase: number,
        auditFraming: CourtFramingMode = framing,
      ) => {
        const auditCal = getCourtCalibration(auditFraming);
        const auditW = size.w;
        const auditH = Math.round(auditW / auditCal.aspectRatio);
        const auditStage = computeCourtStageRect(auditW, auditH, auditFraming);
        const off = document.createElement('canvas');
        off.width = auditW;
        off.height = auditH;
        const octx = off.getContext('2d');
        if (!octx) return null;
        const auditFrame = buildLiveNativeMatchFrame({
          match: auditMatch,
          pointIndex: auditPointIdx,
          strokeIndex: auditStrokeIdx,
          phase: auditPhase,
          holding: false,
          reducedMotion: false,
          framing: auditFraming,
          heroEquipment,
          locale,
        });
        return renderer.render(octx, auditFrame, pack, auditW, auditH, auditStage, {
          reducedMotion: false,
          showContactOverlay: false,
          elapsedSec: 0,
          locale,
        });
      };
    }

    if (!playing || reducedMotion) {
      lastRafTsRef.current = null;
      return;
    }

    const loop = (now: number) => {
      drawOnce(now, true);
      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(rafId);
      lastRafTsRef.current = null;
    };
  }, [
    fallbackActive,
    pack,
    size,
    match,
    pointIndex,
    strokeIndex,
    phaseRef,
    holding,
    playing,
    reducedMotion,
    framing,
    heroEquipment,
    netPossession,
    netTransition,
    locale,
    matchDebug,
    cal.nearY,
    cal.farY,
    equipmentReport,
  ]);

  if (fallbackActive) {
    return (
      <div data-testid="integrated-match-fallback" data-renderer-fallback="legacy">
        {legacyFallback}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      data-testid="integrated-match-stage"
      data-integrated-framing={framing}
      data-pack-ready={pack?.ready ? 'true' : 'loading'}
      data-pack-source={pack ? pack.prebaked ? 'prebaked' : 'runtime' : undefined}
      className="integrated-court-stage"
      style={{ aspectRatio: String(cal.aspectRatio) }}
    >
      <canvas
        ref={canvasRef}
        className="integrated-court-canvas"
        role="img"
        aria-label={
          locale === 'ru'
            ? `Парный матч на корте: ${match.playerName} (вы) и ${match.partnerName} против ${match.opponentName}. Вы играете ${match.playerSide === 'left' ? 'слева' : 'справа'}.`
            : `Doubles court match: ${match.playerName} (you) and ${match.partnerName} vs ${match.opponentName}. You play on the ${match.playerSide}.`
        }
      />

      {activeBanner && (
        <div
          data-testid="integrated-court-banner"
          className={`integrated-court-banner integrated-banner-${activeBanner.tone}`}
          aria-live={playing ? 'off' : 'polite'}
        >
          <span className="integrated-banner-title">{activeBanner.title}</span>
          {activeBanner.detail && (
            <span className="integrated-banner-detail">{activeBanner.detail}</span>
          )}
        </div>
      )}

      {matchDebug && (
        <div
          data-testid="integrated-match-debug"
          className="integrated-debug-strip"
          role="region"
          aria-label="Developer match diagnostics"
        >
          <span>
            DEV · Framing {framing} · {size.w}×{size.h} · Pres-Strikes:{' '}
            {debugSummary?.count ?? 0}
            {debugSummary && debugSummary.count > 0
              ? ` · Med Δ${debugSummary.medianPx}px · Max Δ${debugSummary.maxPx}px`
              : ''}
          </span>
          {debugSummary?.latest && (
            <span>
              Last: {debugSummary.latest.identity} {debugSummary.latest.shot} (
              {debugSummary.latest.poseStatus}) Δ{debugSummary.latest.separationStagePx}px
            </span>
          )}
        </div>
      )}
    </div>
  );
}
