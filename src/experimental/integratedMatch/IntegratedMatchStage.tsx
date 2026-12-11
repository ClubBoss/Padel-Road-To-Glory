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
import { buildLiveNativeMatchFrame } from './nativeMatchAdapter';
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
  const [pack, setPack] = useState<PadelSpritePack | null>(null);
  const [fallbackActive, setFallbackActive] = useState<boolean>(forceLegacy);
  const [size, setSize] = useState<{ w: number; h: number }>({ w: 380, h: 480 });
  const strikeLogRef = useRef<Map<string, RenderedContactTelemetry>>(new Map());
  const [debugSummary, setDebugSummary] = useState<DebugTelemetrySummary | null>(null);

  const cal = getCourtCalibration(framing);
  const equipmentReport = useMemo(
    () => buildEquipmentCoverageReport(heroEquipment),
    [heroEquipment],
  );

  useEffect(() => {
    if (forceLegacy) {
      setFallbackActive(true);
      return;
    }
    let cancelled = false;
    loadPadelSpritePack()
      .then((loaded) => {
        if (!cancelled) {
          setPack(loaded);
          setFallbackActive(false);
        }
      })
      .catch(() => {
        if (!cancelled) setFallbackActive(true);
      });
    return () => {
      cancelled = true;
    };
  }, [forceLegacy]);

  useEffect(() => {
    strikeLogRef.current.clear();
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
      const h = Math.max(280, Math.round(w / cal.aspectRatio));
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

    const drawOnce = (now: number) => {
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

      // Record ONLY exact strike events (never idle, reset, or holding frames!)
      if (matchDebug && telemetry && telemetry.isStrikeEvent) {
        const key = `${telemetry.pointIndex}:${telemetry.strokeIndex}`;
        const prev = strikeLogRef.current.get(key);
        // Keep the closest measurement inside the narrow strike window for that stroke event
        if (!prev || telemetry.separationStagePx < prev.separationStagePx) {
          strikeLogRef.current.set(key, telemetry);
          const summary = summarizeContacts(Array.from(strikeLogRef.current.values()));
          setDebugSummary(summary);
          (window as unknown as Record<string, unknown>).__INTEGRATED_MATCH_TELEMETRY__ = {
            framing,
            seed: match.seed,
            stageWidthPx: Math.round(stage.width),
            stageHeightPx: Math.round(stage.height),
            playableCourtHeightPct: Math.round((cal.nearY - cal.farY) * 1000) / 10,
            equipmentCoverage: equipmentReport,
            contacts: summary,
          };
        }
      }
    };

    drawOnce(performance.now());
    if (!playing || reducedMotion) return;

    const loop = (now: number) => {
      drawOnce(now);
      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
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
      className="integrated-court-stage"
      style={{ aspectRatio: String(cal.aspectRatio) }}
    >
      <canvas
        ref={canvasRef}
        className="integrated-court-canvas"
        role="img"
        aria-label={
          locale === 'ru'
            ? `Парный матч на корте: ${match.playerName} и ${match.partnerName} против ${match.opponentName}`
            : `Doubles court match: ${match.playerName} and ${match.partnerName} vs ${match.opponentName}`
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
            DEV · Framing {framing} · {size.w}×{size.h} · Strikes:{' '}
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
