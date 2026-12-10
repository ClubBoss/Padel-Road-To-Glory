import type { RacketSpecs } from '../../core/types';
import { useEffect, useMemo, useRef, type CSSProperties } from 'react';
import type { CompetitionTier } from '../../core/match/competitionLadder';
import type { NetStep } from '../../core/match/netRally';
import type { MatchScoreEvent } from '../../core/match/contracts';
import {
  oppositePair,
  type RallyPair,
  type RallyShot,
  type RallyStroke,
  type RallyZone,
} from '../../core/match/rallyTrace';
import { heroArt, partnerArt, type AthletePose } from '../../game/assets/livingAthleteArt';
import { AthleteFrame } from './AthleteFrame';
import { MasterclassCourtBackdrop } from '../../experimental/w19/visual/MasterclassCourt';
import { spectacleMode,spectacleSpec } from '../../experimental/bplus/spectacle';
import { SpectacleLayer,applySpectacle } from '../../experimental/bplus/SpectacleLayer';
import { MasterclassAthlete } from '../../experimental/w19/visual/MasterclassAthlete';
import {hybridCourtFrame,hybridCourtMode} from '../../experimental/w19/visual/HybridCourtAthlete';

function spot(pair: RallyPair, zone: RallyZone) {
  const near = pair === 'player_pair';
  const net = zone.endsWith('net');
  const offset = near ? (net ? 48 : 62) : net ? 45 : 37;
  return {
    x: 150 + (zone.startsWith('left') ? -offset : offset),
    y: near ? (net ? 204 : 264) : net ? 148 : 109,
  };
}

const strokePose: Partial<Record<RallyShot, AthletePose>> = {
  smash: 'overhead',
  vibora: 'overhead',
  bandeja: 'overhead',
  lob: 'lob',
  volley: 'volley',
  glass_return: 'glass',
  serve: 'serve',
};

const contactHeight: Partial<Record<AthletePose, number>> = {
  overhead: 40,
  lob: 37,
  glass: 16,
  serve: 14,
  volley: 27,
  swing: 30,
};

const apexByShot: Partial<Record<RallyShot, number>> = {
  lob: 74,
  bandeja: 32,
  vibora: 16,
  smash: 7,
  chiquita: 14,
  serve: 20,
  volley: 12,
  glass_return: 24,
};

/** Shot-specific base duration (ms at 1x speed) so rallies feel readable and sporty. */
export function strokeDurationMs(stroke?: RallyStroke, nextStroke?: RallyStroke, speed = 1): number {
  const baseByShot: Partial<Record<RallyShot, number>> = {
    smash: 680,
    volley: 720,
    vibora: 780,
    serve: 820,
    chiquita: 820,
    bandeja: 860,
    glass_return: 920,
    lob: 1000,
  };
  let base = (stroke && baseByShot[stroke.shot]) ?? 820;
  if (stroke && nextStroke) {
    const targetPair = oppositePair(stroke.pair);
    if (
      nextStroke.shot === 'glass_return' &&
      nextStroke.pair === targetPair &&
      nextStroke.from === stroke.to
    ) {
      base += 160;
    }
  }
  return Math.max(180, Math.round(base / Math.max(0.5, speed)));
}

export function formatShotBadge(stroke: RallyStroke, locale: 'en' | 'ru' = 'en'): string {
  if (locale === 'ru') {
    const labels: Partial<Record<RallyShot,string>> = { smash:'СМЭШ', vibora:'ВИБОРА', bandeja:'БАНДЕХА', lob:'СВЕЧА', volley:'ВОЛЛЕЙ', glass_return:'ОТ СТЕКЛА', chiquita:'ЧИКИТА', serve:'ПОДАЧА', return:'ПРИЁМ' };
    return labels[stroke.shot] ?? 'УДАР';
  }
  switch (stroke.shot) {
    case 'smash':
      return 'SMASH';
    case 'vibora':
      return 'VÍBORA';
    case 'bandeja':
      return 'BANDEJA';
    case 'lob':
      return 'HIGH LOB';
    case 'volley':
      return 'VOLLEY';
    case 'glass_return':
      return 'OFF GLASS';
    case 'chiquita':
      return 'CHIQUITA';
    case 'serve':
      return 'SERVE';
    default: {
      // Distinguish forehand vs backhand cleanly from court side & stroke direction
      const onLeft = stroke.from.startsWith('left');
      const cross = stroke.from.startsWith('left') !== stroke.to.startsWith('left');
      return onLeft !== cross ? 'BACKHAND' : 'FOREHAND';
    }
  }
}

export interface RallyFlightGeometry {
  d: string;
  from: { x: number; y: number };
  to: { x: number; y: number };
  glass?: { x: number; y: number };
  fromFloor: { x: number; y: number };
  toFloor: { x: number; y: number };
  control1: { x: number; y: number };
  apex: number;
}

// Presentation uses only the recorded shot and nonterminal ball state.
export function recordedLobDepth(stroke: RallyStroke | undefined, transition: NetStep | undefined): 'deep' | 'short' | undefined {
  if (!stroke || !transition || stroke.shot !== 'lob' || transition.action !== 'lob' || stroke.pair !== transition.actor || transition.terminal) return;
  if (transition.roll.success && transition.after.ball === 'deep_lob' && stroke.to.endsWith('back')) return 'deep';
  if (!transition.roll.success && transition.after.ball === 'high' && stroke.to.endsWith('net')) return 'short';
}

export function rallyFlight(stroke: RallyStroke, nextStroke?: RallyStroke, lobDepth?: 'deep' | 'short'): RallyFlightGeometry {
  const targetPair = oppositePair(stroke.pair);
  const fromFeet = spot(stroke.pair, stroke.from);
  const toFeet = spot(targetPair, stroke.to);
  const face = stroke.from.startsWith('left') ? 1 : -1;
  const scale = stroke.pair === 'player_pair' ? 1.05 : 0.85;
  const pose = strokePose[stroke.shot] ?? 'swing';
  const from = {
    x: fromFeet.x + face * 15 * scale,
    y: fromFeet.y - (contactHeight[pose] ?? 22) * scale,
  };
  const overheadContact = lobDepth === 'short' && nextStroke?.pair === targetPair && nextStroke.from === stroke.to && (nextStroke.shot === 'smash' || nextStroke.shot === 'bandeja');
  const receiveScale = targetPair === 'player_pair' ? 1.05 : .85;
  const to = overheadContact ? { x: toFeet.x + (stroke.to.startsWith('left') ? 1 : -1) * 15 * receiveScale, y: toFeet.y - 40 * receiveScale } : { x: toFeet.x, y: toFeet.y - 16 };
  const apex = lobDepth === 'deep' ? 86 : lobDepth === 'short' ? 46 : apexByShot[stroke.shot] ?? 20;
  const meetsGlass =
    nextStroke?.shot === 'glass_return' &&
    nextStroke.pair === targetPair &&
    nextStroke.from === stroke.to;
  const glass = meetsGlass
    ? {
        x: to.x + (stroke.to.startsWith('left') ? -12 : 12),
        y: targetPair === 'player_pair' ? 285 : 87,
      }
    : undefined;
  const target = glass ?? to;
  const midpointY = Math.max(26, (from.y + target.y) / 2 - apex);
  const control1 = { x: (from.x + target.x) / 2, y: midpointY };
  const flight = `M${from.x} ${from.y} Q${control1.x} ${control1.y} ${target.x} ${target.y}`;
  return {
    d: glass ? `${flight} Q${glass.x} ${to.y} ${to.x} ${to.y}` : flight,
    from,
    to,
    glass,
    fromFloor: { x: from.x, y: fromFeet.y },
    toFloor: { x: to.x, y: toFeet.y },
    control1,
    apex,
  };
}

function quadPoint(
  p0: { x: number; y: number },
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  t: number,
) {
  const inv = 1 - t;
  return {
    x: inv * inv * p0.x + 2 * inv * t * p1.x + t * t * p2.x,
    y: inv * inv * p0.y + 2 * inv * t * p1.y + t * t * p2.y,
  };
}

export interface SampledBallState {
  x: number;
  y: number;
  shadowX: number;
  shadowY: number;
  radius: number;
  elevation: number;
  inFlight: boolean;
  hitGlass: boolean;
  bounced: boolean;
  bouncePoint: { x: number; y: number };
}

/**
 * Deterministically samples exact ball coordinates, ground shadow, and 3D depth radius
 * for normalized stroke progress p ∈ [0, 1] (windup 0..0.22, flight 0.22..1.0).
 */
export function sampleRallyBall(
  flight: RallyFlightGeometry,
  stroke: RallyStroke,
  progress: number,
): SampledBallState {
  const p = Math.max(0, Math.min(1, progress));
  const contactEnd = 0.22;
  const glassSplit = 0.68;

  // Approximate court-floor bounce location before reaching receiver / back glass
  const bounceT = flight.glass ? 0.56 : 0.68;
  const bouncePoint = {
    x: flight.fromFloor.x + (flight.toFloor.x - flight.fromFloor.x) * bounceT,
    y: flight.fromFloor.y + (flight.toFloor.y - flight.fromFloor.y) * bounceT,
  };

  if (p <= contactEnd) {
    // Windup at racket contact spot
    const perspective = 0.92 + ((flight.from.y - 80) / 220) * 0.18;
    return {
      x: flight.from.x,
      y: flight.from.y,
      shadowX: flight.fromFloor.x,
      shadowY: flight.fromFloor.y,
      radius: 5.0 * perspective,
      elevation: 0.25,
      inFlight: false,
      hitGlass: false,
      bounced: false,
      bouncePoint,
    };
  }

  const u = (p - contactEnd) / (1 - contactEnd);
  let pos: { x: number; y: number };
  let shadowX: number;
  let shadowY: number;
  let elevation: number;
  let hitGlass = false;

  if (flight.glass) {
    if (u <= glassSplit) {
      const segT = u / glassSplit;
      pos = quadPoint(flight.from, flight.control1, flight.glass, segT);
      shadowX = flight.fromFloor.x + (flight.glass.x - flight.fromFloor.x) * segT;
      shadowY = flight.fromFloor.y + (flight.glass.y - flight.fromFloor.y) * segT;
      elevation = Math.sin(segT * Math.PI) * Math.min(1, flight.apex / 55 + 0.25);
    } else {
      hitGlass = true;
      const segT = (u - glassSplit) / (1 - glassSplit);
      const ctrl2 = { x: flight.glass.x, y: flight.to.y };
      pos = quadPoint(flight.glass, ctrl2, flight.to, segT);
      shadowX = flight.glass.x + (flight.toFloor.x - flight.glass.x) * segT;
      shadowY = flight.glass.y + (flight.toFloor.y - flight.glass.y) * segT;
      elevation = (1 - segT) * 0.35 + 0.1;
    }
  } else {
    pos = quadPoint(flight.from, flight.control1, flight.to, u);
    shadowX = flight.fromFloor.x + (flight.toFloor.x - flight.fromFloor.x) * u;
    shadowY = flight.fromFloor.y + (flight.toFloor.y - flight.fromFloor.y) * u;
    const lobBoost = stroke.shot === 'lob' ? 1.0 : stroke.shot === 'bandeja' ? 0.65 : 0.38;
    elevation = Math.sin(u * Math.PI) * lobBoost;
  }

  // Keep ball boldly readable at all court depths (never tiny!)
  const perspective = 0.92 + ((pos.y - 80) / 220) * 0.2;
  const radius = Math.max(4.9, (5.2 + elevation * 1.9) * perspective);
  const isAirShot = stroke.shot === 'volley' || stroke.shot === 'smash';

  return {
    x: pos.x,
    y: pos.y,
    shadowX,
    shadowY,
    radius,
    elevation,
    inFlight: true,
    hitGlass,
    bounced: !isAirShot && u >= bounceT - 0.04,
    bouncePoint,
  };
}

export function RallyCourt({
  stroke,
  nextStroke,
  previousStroke,
  locale = 'en',
  point = 0,
  step = 0,
  moving = false,
  speed = 1,
  reducedMotion = false,
  leftName,
  rightName,
  rivalNames,
  rivalSprites,
  rivalAccent,
  playerSide,
  result,
  formation = false,
  compact = false,
  isShowcase = false,
  kitStage = 1,
  tier = 'local',
  tensionLabel,
  deltaPresentation = false,
  artDirection,
  heroEquipment,
  productClub,
  netPossession,
  netTransition,
  consolidatedPresentation = false,
  refinedPresentation = false,
  motionPhase,
  motionDisplayed,
}: {
  stroke?: RallyStroke;
  nextStroke?: RallyStroke;
  previousStroke?: RallyStroke;
  locale?: 'en' | 'ru';
  point?: number;
  step?: number;
  moving?: boolean;
  speed?: number;
  reducedMotion?: boolean;
  leftName: string;
  rightName: string;
  rivalNames: readonly string[];
  rivalSprites?: readonly [import('../../game/assets/livingAthleteArt').AthleteArt, import('../../game/assets/livingAthleteArt').AthleteArt];
  rivalAccent?: string;
  playerSide: 'left' | 'right';
  result?: MatchScoreEvent;
  formation?: boolean;
  compact?: boolean;
  isShowcase?: boolean;
  kitStage?: number;
  tier?: CompetitionTier;
  tensionLabel?: string;
  deltaPresentation?: boolean;
  productClub?: number;
  netPossession?: RallyPair|'neutral';
  netTransition?: NetStep;
  consolidatedPresentation?: boolean;
  refinedPresentation?: boolean;
  motionPhase?: {current:number};
  motionDisplayed?: {current:number};
  artDirection?: import('../../experimental/bplus/ArtSlice').ArtDirection;
  heroEquipment?: {racketStyle?: RacketSpecs['visualStyle']; championShirt?: boolean; kitColors?: import('../../experimental/bplus/ArtSlice').KitColors; artLoadout?: import('../../experimental/bplus/ArtSlice').ArtKit['artLoadout']};
}) {
  const Frame = deltaPresentation ? MasterclassAthlete : AthleteFrame;
  const hybrid=deltaPresentation&&artDirection==='raster'&&typeof window!=='undefined'?hybridCourtMode(window.location.search):undefined;
  const venue = tier === 'champion' ? 'arena' : tier === 'regional' ? 'coastal' : 'municipal';
  const targetPair = stroke?.pair === 'player_pair' ? 'opponent_pair' : 'player_pair';
  const lobDepth = consolidatedPresentation ? recordedLobDepth(stroke, netTransition) : undefined;
  const path = useMemo(() => stroke && rallyFlight(stroke, nextStroke, lobDepth), [stroke,nextStroke,lobDepth]);
  const animate = Boolean(stroke && moving && !reducedMotion);
  const key = point + ':' + step;
  const durMs = strokeDurationMs(stroke, nextStroke, speed);
  const visualSpeed = durMs + 'ms';

  // Pause-aware RAF refs for buttery 60fps ball flight without SMIL timeline bugs
  const progressRef = useRef<number>(0);
  const lastKeyRef = useRef<string>('');
  const courtRef=useRef<SVGSVGElement>(null);
  const previousTargets=useRef<Record<string,{x:number;y:number}>>({});
  const startTargets=useRef<Record<string,{x:number;y:number}>>({});
  const targetKey=useRef('');
  const vfxMode=motionPhase&&typeof window!=='undefined'?spectacleMode(window.location.search):undefined;
  const vfx=useMemo(()=>vfxMode&&stroke?spectacleSpec(vfxMode,stroke,netTransition,reducedMotion):undefined,[vfxMode,stroke,netTransition,reducedMotion]);
  const vfxRef=useRef<SVGGElement>(null);
  const ballGroupRef = useRef<SVGGElement>(null);
  const ballHaloRef = useRef<SVGCircleElement>(null);
  const ballBodyRef = useRef<SVGCircleElement>(null);
  const ballShineRef = useRef<SVGCircleElement>(null);
  const shadowRef = useRef<SVGEllipseElement>(null);
  const trailRefs = useRef<(SVGCircleElement | null)[]>([]);
  const impactRingRef = useRef<SVGCircleElement>(null);
  const glassRingRef = useRef<SVGCircleElement>(null);
  const bounceRingRef = useRef<SVGEllipseElement>(null);

  if (lastKeyRef.current !== key) {
    lastKeyRef.current = key;
    progressRef.current = 0;
  }

  useEffect(() => {
    if (!stroke || !path) return;

    const applyVisuals = (p: number) => {
      const sample = sampleRallyBall(path, stroke, p);
      if(vfx)applySpectacle(vfxRef.current,vfx,p,path,q=>sampleRallyBall(path,stroke,q));
      if(motionPhase && courtRef.current){
        if(motionDisplayed)motionDisplayed.current=p;
        courtRef.current.setAttribute('data-motion-phase',p.toFixed(4));
        courtRef.current.setAttribute('data-motion-event-key',key);
        for(const actor of courtRef.current.querySelectorAll<SVGGElement>('[data-actor]')){
          const stage=actor.getAttribute('data-rig-stage');
          const target=previousTargets.current[actor.getAttribute('data-actor')??''];
          const origin=startTargets.current[actor.getAttribute('data-actor')??''];
          if(target&&origin&&!reducedMotion){
            const u=Math.min(1,p/(stage==='prepare'?.72:.22));
            const e=u*u*(3-2*u);
            actor.style.transform='translate('+(origin.x+(target.x-origin.x)*e)+'px, '+(origin.y+(target.y-origin.y)*e)+'px)';
          }
          if(stage){
            const t=stage==='prepare'?Math.min(.14,p*.14/.72):stage==='recover'?1:p<=.22?.14+p*.08/.22:p;
            const frame=Math.max(0,Math.min(24,Math.round(t<=.22?t/.22*6:6+(t-.22)/.78*18)));
            const rig=actor.querySelector('[data-rig-frame]');
            if(rig){
              rig.setAttribute('data-rig-frame',String(frame));
              for(const filter of rig.querySelectorAll('[data-rig-filter]'))filter.setAttribute('x',String(frame*128));
              for(const layer of rig.querySelectorAll('[data-rig-row]')){
                layer.setAttribute('viewBox',(frame*128)+' '+(Number(layer.getAttribute('data-rig-row'))*128)+' 128 128');
              }
            }
          }else{
            const active=actor.querySelector('[data-clock-pose]');
            if(active){
              for(const el of active.querySelectorAll<SVGGElement>('.rally-windup,.rally-contact,.rally-recover')){
                el.style.animation='none';
                el.style.opacity=el.classList.contains(p<.22?'rally-windup':p<.68?'rally-contact':'rally-recover')?'1':'0';
              }
            }
          }
        }
      }
      if (ballHaloRef.current) {
        ballHaloRef.current.setAttribute('cx', sample.x.toFixed(2));
        ballHaloRef.current.setAttribute('cy', sample.y.toFixed(2));
        ballHaloRef.current.setAttribute('r', (sample.radius + 2.3).toFixed(2));
      }
      if (ballBodyRef.current) {
        ballBodyRef.current.setAttribute('cx', sample.x.toFixed(2));
        ballBodyRef.current.setAttribute('cy', sample.y.toFixed(2));
        ballBodyRef.current.setAttribute('r', sample.radius.toFixed(2));
      }
      if (ballShineRef.current) {
        ballShineRef.current.setAttribute('cx', (sample.x - sample.radius * 0.3).toFixed(2));
        ballShineRef.current.setAttribute('cy', (sample.y - sample.radius * 0.32).toFixed(2));
        ballShineRef.current.setAttribute('r', Math.max(1.3, sample.radius * 0.34).toFixed(2));
      }
      if (shadowRef.current) {
        const shadowScale = 1 + sample.elevation * 0.55;
        shadowRef.current.setAttribute('cx', sample.shadowX.toFixed(2));
        shadowRef.current.setAttribute('cy', sample.shadowY.toFixed(2));
        shadowRef.current.setAttribute('rx', (5.4 * shadowScale).toFixed(2));
        shadowRef.current.setAttribute('ry', (2.3 * shadowScale).toFixed(2));
        shadowRef.current.setAttribute(
          'opacity',
          Math.max(0.18, 0.56 - sample.elevation * 0.3).toFixed(2),
        );
      }
      // Tapered 5-dot kinetic motion trail behind ball during flight
      const trailStep = 0.048;
      trailRefs.current.forEach((dot, idx) => {
        if (!dot) return;
        const tp = p - (idx + 1) * trailStep;
        if (motionPhase || !sample.inFlight || reducedMotion || tp <= 0.22) {
          dot.setAttribute('opacity', '0');
          return;
        }
        const prevSample = sampleRallyBall(path, stroke, tp);
        const fade = Math.max(0, (consolidatedPresentation && stroke.shot !== 'smash' && stroke.shot !== 'vibora' ? 0.35 : 0.62) - idx * 0.12);
        dot.setAttribute('cx', prevSample.x.toFixed(2));
        dot.setAttribute('cy', prevSample.y.toFixed(2));
        dot.setAttribute('r', Math.max(1.8, prevSample.radius * (0.72 - idx * 0.1)).toFixed(2));
        dot.setAttribute('opacity', fade.toFixed(2));
      });
      // Contact impact ring burst at racket strike (p = 0.20..0.44)
      if (impactRingRef.current) {
        if (!motionPhase && p >= 0.2 && p <= 0.46 && !reducedMotion) {
          const t = (p - 0.2) / 0.26;
          impactRingRef.current.setAttribute('r', (4.5 + t * 11).toFixed(2));
          impactRingRef.current.setAttribute('opacity', (1 - t).toFixed(2));
        } else {
          impactRingRef.current.setAttribute('opacity', '0');
        }
      }
      // Glass rebound flash when ball strikes the back glass wall
      if (glassRingRef.current) {
        if (!motionPhase && path.glass && p >= 0.72 && p <= 0.98 && !reducedMotion) {
          const t = (p - 0.72) / 0.26;
          glassRingRef.current.setAttribute('r', (4 + t * 12).toFixed(2));
          glassRingRef.current.setAttribute('opacity', (0.95 - t * 0.9).toFixed(2));
        } else if (path.glass && reducedMotion) {
          glassRingRef.current.setAttribute('r', '6');
          glassRingRef.current.setAttribute('opacity', '0.75');
        } else {
          glassRingRef.current.setAttribute('opacity', '0');
        }
      }
      // Court floor bounce ripple
      if (bounceRingRef.current) {
        const isAir = stroke.shot === 'volley' || stroke.shot === 'smash' || lobDepth === 'short' && nextStroke?.shot === 'smash' || lobDepth === 'short' && nextStroke?.shot === 'bandeja';
        const bounceP = path.glass ? 0.64 : 0.73;
        if (!motionPhase && !isAir && !reducedMotion && p >= bounceP && p <= bounceP + 0.22) {
          const t = (p - bounceP) / 0.22;
          bounceRingRef.current.setAttribute('cx', sample.bouncePoint.x.toFixed(2));
          bounceRingRef.current.setAttribute('cy', sample.bouncePoint.y.toFixed(2));
          bounceRingRef.current.setAttribute('rx', (4 + t * 8.5).toFixed(2));
          bounceRingRef.current.setAttribute('ry', (2 + t * 3.5).toFixed(2));
          bounceRingRef.current.setAttribute('opacity', (0.75 * (1 - t)).toFixed(2));
        } else {
          bounceRingRef.current.setAttribute('opacity', '0');
        }
      }
    };

    // Reduced motion: place cleanly mid-flight so players can see trajectory + ball clearly
    if (reducedMotion) {
      applyVisuals(0.62);
      return;
    }

    // Paused: preserve current exact flight position (or 0.62 if just stepped manually)
    if (!moving) {
      applyVisuals(motionPhase?motionPhase.current:deltaPresentation ? progressRef.current : progressRef.current > 0.05 ? progressRef.current : 0.62);
      return;
    }

    // Active playback: smooth 60fps RAF synced to durMs, resuming cleanly from progressRef
    let frameId = 0;
    let lastTs = performance.now();
    applyVisuals(motionPhase?motionPhase.current:progressRef.current);

    const stepFrame = (now: number) => {
      const dt = Math.min(64, Math.max(0, now - lastTs));
      lastTs = now;
      progressRef.current = motionPhase?motionPhase.current:Math.min(1, progressRef.current + dt / durMs);
      applyVisuals(progressRef.current);
      if (progressRef.current < 1) {
        frameId = window.requestAnimationFrame(stepFrame);
      }
    };

    frameId = window.requestAnimationFrame(stepFrame);
    return () => window.cancelAnimationFrame(frameId);
  }, [key, stroke, path, moving, durMs, reducedMotion, deltaPresentation, consolidatedPresentation, lobDepth, nextStroke,motionPhase,motionDisplayed,vfx]);

  const initialSample = stroke && path ? sampleRallyBall(path, stroke, reducedMotion ? 0.62 : 0.52) : null;
  const farSprites = rivalSprites ?? (['rival_a', 'rival_b'] as const);
  const farBorderColor = rivalAccent ?? '#e9ab81';

  const actors = (['opponent_pair', 'player_pair'] as const).flatMap((pair) =>
    (['left', 'right'] as const).map((side, i) => {
      const zone =
        stroke?.pair === pair ? stroke.from : stroke && targetPair === pair ? stroke.to : undefined;
      const depth = zone ? zone.endsWith('net')?'net':'back' : netPossession===pair?'net':'back';
      const far = pair === 'opponent_pair';
      const name = far ? (rivalNames[i] ?? 'Rival ' + (i + 1)) : i === 0 ? leftName : rightName;
      const active = stroke?.pair === pair && Boolean(stroke.from.startsWith(side));
      const receiving = Boolean(stroke && targetPair === pair && stroke.to.startsWith(side));
      const pose: AthletePose =
        active && stroke
          ? (strokePose[stroke.shot] ?? 'swing')
          : result && !stroke
            ? result.winningPair === pair
              ? 'celebrate'
              : 'reset'
            : deltaPresentation && receiving
              ? 'ready'
              : far
                ? 'ready'
                : 'rear';
      // Recorded hitter/receiver positions remain exact ball-flight anchors.
      // The other player covers the middle and follows the pair's depth instead of
      // mirroring the active player mechanically. Preserve the canonical renderer.
      const position = spot(pair, (side + '_' + depth) as RallyZone);
      if (zone && !active && !receiving) {
        if (deltaPresentation) {
          const previousZone = previousStroke?.pair === pair ? previousStroke.from : previousStroke && oppositePair(previousStroke.pair) === pair ? previousStroke.to : undefined;
          const previousDepth = previousZone?.endsWith('net') ? 'net' : 'back';
          const after = consolidatedPresentation && netTransition && !netTransition.terminal ? netTransition.after.net : undefined;
          const supportDepth = lobDepth === 'deep' && targetPair === pair ? 'back' : lobDepth === 'short' ? targetPair === pair ? 'net' : 'back' : after && after !== 'neutral' ? after === pair ? 'net' : 'back' : netPossession&&netPossession!=='neutral'?netPossession===pair?'net':'back':stroke?.shot === 'serve' && stroke.pair === pair ? 'net' : depth;
          const support = spot(pair, (side + '_' + supportDepth) as RallyZone);
          const prior = spot(pair, (side + '_' + previousDepth) as RallyZone);
          position.x = support.x + (side === 'left' ? 10 : -10);
          position.y = support.y * .8 + prior.y * .2 + (far ? -1 : 1) * (supportDepth === 'net' ? 8 : -8);
        } else {
          position.y += (far ? -1 : 1) * (depth === 'net' ? 12 : -15);
        }
      }
      return {
        pair,
        side,
        far,
        name,
        active,
        receiving,
        pose,
        art: far
          ? farSprites[i]!
          : side === playerSide
            ? heroArt(artDirection?1:kitStage)
            : partnerArt(name),
        ...position,
      };
    }),
  );
  actors.sort((a, b) => a.y - b.y);
  if(motionPhase && targetKey.current!==key){
    targetKey.current=key;
    startTargets.current=previousTargets.current;
    previousTargets.current=Object.fromEntries(actors.map(a=>[a.pair+':'+a.side,{x:a.x,y:a.y}]));
  }

  const shotBadge = stroke && !consolidatedPresentation ? formatShotBadge(stroke,locale) : null;
  const isPlayerHit = stroke?.pair === 'player_pair';
  const svgViewBox = compact && artDirection ? '0 20 300 310' : compact ? '0 14 300 282' : '0 0 300 330';

  return (
    <svg
      ref={courtRef}
      data-hybrid-court={hybrid}
      data-motion-pilot={motionPhase?'authentic-rig':undefined}
      data-spectacle-mode={vfxMode}
      viewBox={svgViewBox}
      className={`mx-auto block w-full bg-[#111b21] ${compact ? 'max-w-[300px] max-h-[218px]' : 'max-w-[360px]'}`}
      role="img"
      aria-label={
        (locale==='ru' && consolidatedPresentation ? (formation?'Позиции пары':'Визуализация парного розыгрыша') : formation ? 'Doubles formation' : 'Doubles court rally visualization') +
        (locale==='ru' && consolidatedPresentation?'. Ваша пара: ':'. Your pair: ') +
        leftName +
        ', ' +
        rightName +
        '.'
      }
      data-testid={formation ? 'court-formation' : 'rally-court'}
      data-art-court={artDirection} data-showcase={isShowcase ? 'true' : undefined}
      data-lob-depth={lobDepth}
      data-playback-point={consolidatedPresentation?point:undefined}
      data-playback-stroke={consolidatedPresentation?step:undefined}
    >
      <defs>
        <linearGradient id="w17-floodlight-l" x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0%" stopColor={isShowcase ? '#FFE4A3' : '#BEEBFF'} stopOpacity={isShowcase ? '0.24' : '0.1'} />
          <stop offset="100%" stopColor="#FFE4A3" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="w17-floodlight-r" x1="1" y1="0" x2="0.6" y2="1">
          <stop offset="0%" stopColor={isShowcase ? '#FFE4A3' : '#BEEBFF'} stopOpacity={isShowcase ? '0.24' : '0.1'} />
          <stop offset="100%" stopColor="#FFE4A3" stopOpacity="0" />
        </linearGradient>
      </defs>

      <rect width="300" height="330" fill="#111b21" />
      <image
        href={'/assets/w13/' + venue + '-court.png'}
        width="300"
        height="330"
        style={{ imageRendering: 'pixelated' }}
      />
      {deltaPresentation && <MasterclassCourtBackdrop tier={tier} productClub={productClub} artDirection={artDirection}/>}

      {/* Subtle atmospheric contrast & glass enclosure specular sheen */}
      <rect width="300" height="330" fill="#081219" opacity={isShowcase ? '0.14' : '0.09'} pointerEvents="none" />

      {/* Tempered Padel Glass Wall Reflections (back & side walls) */}
      {!(artDirection==='raster'&&tier==='local')&&<g aria-hidden="true" pointerEvents="none" opacity="0.22">
        <path d="M96 78 L112 78 L106 100 L90 100 Z" fill="#C9F7FF" />
        <path d="M188 78 L200 78 L195 100 L183 100 Z" fill="#C9F7FF" />
        <path d="M26 238 L34 214 L38 214 L30 238 Z" fill="#B5F2FF" />
        <path d="M270 238 L262 214 L266 214 L274 238 Z" fill="#B5F2FF" />
      </g>}

      {/* Stadium Floodlight Beams for Showcase Finales & Champions Arena */}
      {(isShowcase || tier === 'champion') && (
        <g aria-hidden="true" pointerEvents="none">
          <polygon points="36,10 105,10 175,260 65,260" fill="url(#w17-floodlight-l)" />
          <polygon points="195,10 264,10 235,260 125,260" fill="url(#w17-floodlight-r)" />
        </g>
      )}

      {/* Showcase Finale Marquee Banner on Upper Back-Glass Rail */}
      {isShowcase && !tensionLabel && !shotBadge && (
        <g data-testid="court-showcase-banner" aria-hidden="true">
          <rect
            x="92"
            y={compact ? '20' : '12'}
            width="116"
            height="17"
            rx="4"
            fill="#241B14"
            stroke="#F4C87A"
            strokeWidth="1.15"
            opacity="0.95"
          />
          <text
            x="150"
            y={compact ? '31.5' : '23.5'}
            textAnchor="middle"
            fill="#FFE6A8"
            fontSize="8.2"
            fontWeight="800"
            letterSpacing="0.8"
          >
            {tier === 'champion' ? 'CHAMPIONS SHOWCASE' : 'CIRCUIT SHOWCASE'}
          </text>
        </g>
      )}

      {/* Tension Banner (Golden Point / Tiebreak / Match Point) */}
      {tensionLabel && !formation && (
        <g data-testid="match-tension-badge" aria-hidden="true">
          <rect
            x="92"
            y="8"
            width="116"
            height="19"
            rx="5"
            fill="#2B1A1E"
            stroke="#F4B956"
            strokeWidth="1.2"
          />
          <text
            x="150"
            y="20.5"
            textAnchor="middle"
            fill="#FFE6A3"
            fontSize="8.8"
            fontWeight="800"
            letterSpacing="0.6"
          >
            {tensionLabel}
          </text>
        </g>
      )}

      {/* Active Shot Callout Tag */}
      {shotBadge && !formation && (
        <g data-testid="active-shot-badge" aria-hidden="true">
          <rect
            x="104"
            y={tensionLabel ? '30' : '10'}
            width="92"
            height="18"
            rx="4.5"
            fill={isPlayerHit ? '#153930' : '#3E2228'}
            stroke={isPlayerHit ? '#79E5B5' : '#F09D8B'}
            strokeWidth="1"
            opacity="0.94"
          />
          <text
            x="150"
            y={tensionLabel ? '42' : '22'}
            textAnchor="middle"
            fill="#FFF7E6"
            fontSize="8.5"
            fontWeight="800"
            letterSpacing="0.55"
          >
            {shotBadge}
          </text>
        </g>
      )}

      {/* Padel Net: registered raster includes the exact static net. */}
      {!(artDirection==='raster'&&tier==='local')&&<g aria-hidden="true">
        <rect x="56" y="174" width="188" height="10" fill="#132c36" opacity=".85" />
        <path d="M56 177h188 M56 180h188" stroke="#618991" strokeWidth=".7" />
        {Array.from({ length: 47 }, (_, i) => i * 4 + 58).map((x) => (
          <path key={x} d={`M${x} 175v9`} stroke="#618991" strokeWidth=".6" />
        ))}
        {deltaPresentation && <path d="M56 185h188" stroke="#102a36" strokeWidth="2" opacity=".7" />}
        <path d="M56 174h188" stroke={isShowcase ? '#F7D496' : '#f3e4bb'} strokeWidth={deltaPresentation ? 2 : 1.6} />
        <path d="M56 172v15 M244 172v15" stroke="#273f4b" strokeWidth="3" />
      </g>}

      {/* Athletes sorted by depth (back to front) */}
      {actors.map((a) => {
        const scale = productClub!==undefined ? (a.far ? .96 : 1.14) : a.far ? .85 : 1.05;
        const flip = a.side === 'right';
        const rigStage=motionPhase&&!reducedMotion&&artDirection==='raster'&&stroke?
          a.active&&stroke.shot==='smash'?'strike':
          a.receiving&&nextStroke?.shot==='smash'&&nextStroke.pair===a.pair&&nextStroke.from.startsWith(a.side)?'prepare':
          a.receiving&&previousStroke?.shot==='smash'&&previousStroke.pair===a.pair&&previousStroke.from.startsWith(a.side)?'recover':undefined:undefined;
        const useRig=Boolean(rigStage&& (a.art.startsWith('hero')||['mateo','rival_a','rival_b'].includes(a.art)));
        const timedPose=(animate||Boolean(motionPhase&&!reducedMotion))&&a.active&&!useRig;
        const label = a.name.length > 11 ? a.name.slice(0, 10) + '…' : a.name;
        const isWinnerCelebrating = Boolean(result && !stroke && result.winningPair === a.pair);
        const hero=a.pair==='player_pair'&&a.side===playerSide;
        const original=hero?heroEquipment:undefined;
        const origin=startTargets.current[a.pair+':'+a.side];
        const runDirection=origin?a.x-origin.x:undefined;
        const renderFrame=(pose:AthletePose,className?:string,rig=false)=>{
          const shotKind=stroke?.shot==='return'&&a.active?(formatShotBadge(stroke,'en')==='BACKHAND'?'backhand':'forehand'):undefined;
          const adopted=hybrid&&!rig?hybridCourtFrame({name:a.name,hero,far:a.far,pose,scale,className,loadout:original?.artLoadout,strokeKind:shotKind,runDirection,contact:pose==='swing'&&a.active&&path?{x:path.from.x-a.x,y:path.from.y-a.y}:undefined}):undefined;
          return adopted??<Frame athlete={a.art} {...(deltaPresentation?{artDirection}:undefined)} {...original} pose={pose} scale={scale} flip={flip} className={className} {...(rig?{motionRig:true}:undefined)}/>;
        };
        return (
          <g
            key={a.pair + a.side}
            data-actor={a.pair + ':' + a.side}
            data-rig-stage={useRig?rigStage:undefined}
            data-role={a.active ? 'hitter' : a.receiving ? 'receiver' : 'support'}
            data-player={a.pair === 'player_pair' && a.side === playerSide ? 'true' : undefined}
            className={animate && !motionPhase ? 'rally-position' : undefined}
            style={{ transform: `translate(${a.x}px, ${a.y}px)`, '--stroke-time': visualSpeed } as CSSProperties}
          >
            <ellipse cy="2" rx={a.far ? 12 : 15} ry="4" fill="#0B181E" opacity=".68" />
            {refinedPresentation&&a.pair==='player_pair'&&a.side===playerSide&&<ellipse data-testid="refined-hero-marker" cy="2" rx="20" ry="7" fill="none" stroke="#f8c773" strokeWidth="2" opacity=".95"/>}
            {a.active && (
              <ellipse
                cy="2"
                rx="18"
                ry="5.4"
                fill="none"
                stroke="#E5FF2E"
                strokeWidth="1.6"
                opacity="0.92"
              />
            )}
            {deltaPresentation && a.receiving && !a.active && (
              <ellipse data-testid="rally-receiving-zone" cy="2" rx="18" ry="5.5" fill="none" stroke="#a6e2ef"
                strokeWidth="1.3" strokeDasharray="3 2" opacity=".85" />
            )}
            {isWinnerCelebrating && (
              <ellipse
                cy="2"
                rx="19"
                ry="5.8"
                fill="none"
                stroke={a.pair === 'player_pair' ? '#79E5B5' : '#F09D8B'}
                strokeWidth="1.6"
                className={motionPhase || deltaPresentation && reducedMotion ? undefined : 'rally-celebrate-ring'}
              />
            )}
            <g
              key={(animate||motionPhase) && (a.active || a.receiving) ? key : 'still'}
              data-pose={a.pose}
              data-clock-pose={motionPhase&&!useRig?'':undefined}
              className={animate && a.receiving && !motionPhase ? 'rally-receiver' : undefined}
              style={
                {
                  '--stroke-time': visualSpeed,
                  '--lunge': flip ? '-8px' : '8px',
                } as CSSProperties
              }
            >
              {timedPose && renderFrame('step','rally-windup')}
              {timedPose && renderFrame('reset','rally-recover')}
              {renderFrame(useRig?'overhead':a.pose,timedPose?'rally-contact':undefined,useRig)}
            </g>
            <rect
              data-court-nameplate=""
              x="-34"
              y="7"
              width="68"
              height="15"
              rx="3"
              fill={deltaPresentation && a.pair === 'player_pair' && a.side === playerSide ? '#1b3931' : '#11202A'}
              stroke={refinedPresentation&&a.pair==='player_pair'&&a.side===playerSide?'#f8c773':a.active ? '#E5FF2E' : a.far ? farBorderColor : '#79d6ae'}
              strokeWidth={a.active || (deltaPresentation && a.pair === 'player_pair' && a.side === playerSide) ? '1.3' : '.75'}
            />
            <svg x="-32" y="7" width="64" height="15" overflow="hidden">
              <text
                x="32"
                y="10.7"
                fill="#fff1dd"
                fontSize="9.5"
                fontWeight="700"
                textAnchor="middle"
              >
                {refinedPresentation&&a.pair==='player_pair'&&a.side===playerSide?(locale==='ru'?'ВЫ':'YOU'):label}
              </text>
            </svg>
          </g>
        );
      })}

      {/* High-Contrast Ball, Ground Shadow, Kinetic Trail, Glass Rebound & Impact Rings */}
      {stroke && path && initialSample && (
        <g data-shot={stroke.shot} data-testid="rally-ball-layer">
          {/* Subtle flight arc guide */}
          <path
            d={path.d}
            stroke={deltaPresentation && stroke.shot === 'glass_return' ? '#a5e7e6' : stroke.shot === 'lob' ? '#9EEBFF' : '#FFE875'}
            strokeWidth={animate ? 1.5 : 2}
            strokeDasharray={deltaPresentation && stroke.shot === 'smash' ? '8 3' : deltaPresentation && stroke.shot === 'volley' ? '2 3' : '4 4'}
            fill="none"
            opacity={animate ? (productClub!==undefined?'.18':'.42') : '.76'}
          />

          {/* Ground shadow on court plane */}
          <ellipse
            ref={shadowRef}
            data-testid="rally-ball-shadow"
            cx={initialSample.shadowX}
            cy={initialSample.shadowY}
            rx="5.6"
            ry="2.4"
            fill="#061015"
            opacity="0.45"
          />

          {/* Court bounce ripple */}
          <ellipse
            ref={bounceRingRef}
            cx={initialSample.bouncePoint.x}
            cy={initialSample.bouncePoint.y}
            rx="5"
            ry="2.2"
            fill="none"
            stroke="#FFF4B8"
            strokeWidth="1.4"
            opacity="0"
          />

          {/* Back-glass rebound ring */}
          {path.glass && (
            <>
              <circle
                data-glass-contact=""
                cx={path.glass.x}
                cy={path.glass.y}
                r="5.5"
                fill="#7CF5FF"
                fillOpacity="0.18"
                stroke="#8CF7FF"
                strokeWidth="1.6"
              />
              <circle
                ref={glassRingRef}
                cx={path.glass.x}
                cy={path.glass.y}
                r="6"
                fill="none"
                stroke="#B8FBFF"
                strokeWidth="2"
                opacity="0"
              />
            </>
          )}

          {/* Racket contact burst ring */}
          <circle
            ref={impactRingRef}
            cx={path.from.x}
            cy={path.from.y}
            r="6"
            fill="none"
            stroke="#FFF4A3"
            strokeWidth="2"
            opacity="0"
          />

          {/* 5-dot tapered kinetic motion trail */}
          {[0, 1, 2, 3, 4].map((idx) => (
            <circle
              key={idx}
              ref={(el) => {
                trailRefs.current[idx] = el;
              }}
              cx={initialSample.x}
              cy={initialSample.y}
              r={Math.max(1.8, 3.8 - idx * 0.5)}
              fill="#D9FF33"
              opacity="0"
            />
          ))}

          {vfx&&<SpectacleLayer spec={vfx} locale={locale} layerRef={vfxRef}/>}
          {/* High-contrast optic yellow-lime padel ball */}
          <g ref={ballGroupRef} data-testid="rally-ball">
            <circle
              ref={ballHaloRef}
              cx={initialSample.x}
              cy={initialSample.y}
              r={initialSample.radius + 2.3}
              fill="#071219"
              opacity="0.82"
            />
            <circle
              ref={ballBodyRef}
              data-testid="rally-ball-core"
              cx={initialSample.x}
              cy={initialSample.y}
              r={initialSample.radius}
              fill="#E5FF2E"
              stroke="#0C1921"
              strokeWidth="1.4"
            />
            <circle
              ref={ballShineRef}
              cx={initialSample.x - 1.5}
              cy={initialSample.y - 1.6}
              r="1.8"
              fill="#FFFFFF"
              opacity="0.85"
            />
          </g>
        </g>
      )}

      {/* Point Resolution Celebration Banner */}
      {result && !stroke && (
        <g data-testid="point-reaction" className={deltaPresentation && reducedMotion ? undefined : 'rally-point-banner'}>
          <rect
            x="64"
            y="286"
            width="172"
            height="28"
            rx="6"
            fill={result.winningPair === 'player_pair' ? '#1B5E46' : '#6E2E3B'}
            stroke={result.winningPair === 'player_pair' ? '#9CF2C7' : '#F5B5A8'}
            strokeWidth="1.3"
          />
          <text
            x="150"
            y="303.5"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="10.2"
            fontWeight="800"
            letterSpacing="0.45"
          >
            {locale === 'ru' ? (result.winningPair === 'player_pair' ? 'ВАШЕ ОЧКО' : 'ОЧКО СОПЕРНИКОВ') : result.winningPair === 'player_pair' ? 'YOUR POINT' : "RIVALS' POINT"}
            {!consolidatedPresentation && locale === 'en' && result.shotType && result.shotType !== 'unforced_error'
              ? ' · ' + result.shotType.replaceAll('_', ' ').toUpperCase()
              : ''}
          </text>
        </g>
      )}
    </svg>
  );
}
