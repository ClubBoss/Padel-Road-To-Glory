import { COURT_WORLD } from '../integratedMatch/courtProjection';
import { DEFAULT_HERO_EQUIPMENT, DEFAULT_PARTNER_EQUIPMENT, DEFAULT_RIVAL_EQUIPMENT, resolveNativeActorIdentity, type EquipmentLoadout } from '../integratedMatch/contract';
import type { LiveAthleteIdentity } from './liveAthleteIdentity';
import type { MatchRenderFrame } from '../integratedMatch/PadelMatchRenderer';
import { resolveIdentityActionBank, type PadelSpritePack } from '../integratedMatch/spriteAtlas';
import {castBankFromPack,resolveGeneratedCastVisualProfile} from '../integratedMatch/castIdentity';
import { resolveRegionalIdentity } from '../integratedMatch/regionalSprites';
import { strokeRecovery } from '../integratedMatch/strokeExpression';
import { advanceBall } from './ball';
import type { Locomotion } from './locomotion';
import { type Athlete, type PracticePoint, type PracticeEvent, reachOf, STEP,isManualService,isManualServiceCareerExecution } from './simulation';

export type ContactEvent = Extract<PracticeEvent, { kind: 'surface' }>;

const NAMES = {
  en: { alex: 'Alex', mateo: 'Mateo', mia: 'Mia', leo: 'Leo' },
  ru: { alex: 'Алекс', mateo: 'Матео', mia: 'Мия', leo: 'Лео' },
} as const;

/** Where an unbounced ball will first touch the floor, so its landing can be read before it arrives. */
export function predictLanding(point: Readonly<PracticePoint>): { x: number; z: number; ticks: number } | undefined {
  if (point.ready || point.result || point.ball.bounced) return undefined;
  const probe = { ...point.ball };
  let landing: { x: number; z: number; ticks: number } | undefined;
  for (let i = 1; i <= 150 && !landing; i += 1) {
    if (advanceBall(probe, STEP, c => { if (c.surface === 'floor') landing ??= { x: c.x, z: c.z, ticks: i }; })) break;
    if (probe.bounced && !landing) break;
  }
  return landing;
}

/**
 * Presentation-only strike target for an athlete's scheduled stroke. Before the
 * impact tick this forecasts a copy of the kernel ball; after a real contact it
 * returns the recorded kernel contact. It never touches the live ball.
 */
export function predictStrike(point: Readonly<PracticePoint>, actor: Athlete, serving: boolean): MatchRenderFrame['actors'][number]['strike'] {
  const stroke = actor.stroke;
  if (!stroke || point.ready) return undefined;
  const ticksToImpact = stroke.impact - point.tick;
  if (stroke.madeContact) {
    for (let i = point.events.length - 1; i >= 0; i -= 1) {
      const ev = point.events[i]!;
      if (ev.tick < stroke.start) break;
      if (ev.kind === 'stroke' && ev.actor === actor.id && ev.tick === stroke.impact) {
        return { x: ev.x, y: ev.y, z: ev.z, ticksToImpact, madeContact: true };
      }
    }
    return undefined;
  }
  if (ticksToImpact < 0 || ticksToImpact > 30) return undefined;
  const probe = { ...point.ball };
  if (serving) {
    // Mirrors the kernel's vertical serve drop; x and z do not move before the strike.
    for (let i = 0; i < ticksToImpact; i += 1) {
      probe.vy -= 9.81 * STEP;
      probe.y += probe.vy * STEP;
      if (probe.y <= COURT_WORLD.BALL_RADIUS) { probe.y = COURT_WORLD.BALL_RADIUS; probe.vy = -probe.vy * 0.72; }
    }
  } else {
    for (let i = 0; i < ticksToImpact; i += 1) if (advanceBall(probe, STEP)) return undefined;
  }
  if (stroke.explicit && (Math.hypot(probe.x - actor.x, probe.z - actor.z) > reachOf(actor) + Math.hypot(actor.vx, actor.vz) * ticksToImpact * STEP || probe.hitter === actor.team)) return undefined;
  return { x: probe.x, y: probe.y, z: probe.z, ticksToImpact, madeContact: false };
}

export type BallGuide = 'off' | 'landing' | 'path';

/** In the current versioned career kernel both sides serve automatically.
 * The held rally-aim gesture cannot steer the vertical drop / scheduled service.
 * This presentation gate does not alter input ownership or the recorded serve. */
export function automaticServeOpening(enabled: boolean, point: Pick<PracticePoint, 'serve' | 'hits'|'racketVersion'>): boolean {
  return enabled && Boolean(point.serve) && point.hits === 0 && !(isManualService(point.racketVersion)&&point.serve?.server==='alex');
}

/** The legal target is meaningful from the very first ready tick until actual
 * Alex contact. The serve windup continues beyond the generic ready phase. */
export function careerManualServiceWindow(point: Pick<PracticePoint, 'serve'|'hits'|'result'|'racketVersion'>): boolean {
  return isManualServiceCareerExecution(point.racketVersion) && point.serve?.server==='alex' && point.hits===0 && !point.result;
}

/** A brief landing load after the other pair actually sends the ball. */
export function receiverLoad(age: number): number {
  if (age < 0 || age >= 10) return 0;
  return age <= 3 ? age / 3 : (10 - age) / 7;
}

/** Explicit prediction (optional): the ball's next 0.7 s of flight, sampled every 3 ticks. */
export function predictPath(point: Readonly<PracticePoint>): Array<{ x: number; y: number; z: number }> {
  if (point.ready || point.result) return [];
  const probe = { ...point.ball };
  const path = [{ x: probe.x, y: probe.y, z: probe.z }];
  for (let i = 0; i < 14; i += 1) {
    if (advanceBall(probe, STEP * 3)) break;
    path.push({ x: probe.x, y: probe.y, z: probe.z });
  }
  return path;
}

export function practiceFrame(point: Readonly<PracticePoint>, pointIndex: number, pack: PadelSpritePack,
  contacts: readonly ContactEvent[], locale: keyof typeof NAMES,
  loco: ReadonlyMap<string, Locomotion>, trail: ReadonlyArray<{ x: number; y: number; z: number }> = [], guide: BallGuide = 'landing', exhibition?: { names?: Record<keyof typeof NAMES.en, string>; equipment: EquipmentLoadout; generatedCast?:Readonly<{style:'power'|'agility'|'control'}> },
  visualMode?: MatchRenderFrame['visualMode'], lockWindup = false, reducedMotion = false, experience = false, continuousCourt = false, clubhousePresentation = false, ordinaryCourtFx = false, athleteIdentity?: LiveAthleteIdentity, truthfulServiceAim = false): MatchRenderFrame {
  const enhanced = Boolean(visualMode);
  const premium = visualMode === 'premium-v1';
  const serviceLabAim=isManualService(point.racketVersion) && point.hits===0;
  const aim = automaticServeOpening(truthfulServiceAim, point) ? undefined : point.aimPreview(lockWindup);
  const alex = point.athletes[0];
  const alexMadeExplicitContact = Boolean(alex?.stroke?.explicit && alex.stroke.madeContact);
  const aimPreview = premium && aim && alex && (!point.ready || careerManualServiceWindow(point)) && !point.result && !alexMadeExplicitContact ? {
    origin: { x: alex.x, y: 1.05, z: alex.z },
    target: { x: aim.x, z: aim.z },
    gesture: aim.gesture,
    color: aim.gesture === 'pressure' ? '#ff9a5a' : aim.gesture === 'finesse' ? '#7dd3fc' : '#ffe08a',
    apexY: aim.gesture === 'finesse' ? 3.4 : aim.gesture === 'pressure' ? 1.35 : 2.0,
    ...(serviceLabAim ? {targetOnly:true as const} : {}),
    ...(careerManualServiceWindow(point) ? {careerServiceTarget:true as const} : {}),
  } : undefined;
  // Trail warms only while a genuinely fast shot (real simulated ball speed) is in flight,
  // and cools slightly on high lobs when enhanced visual feedback is opted in.
  const lastStroke = [...point.events].reverse().find(ev => ev.kind === 'stroke');
  const powerful = enhanced
    ? lastStroke?.kind === 'stroke' && (lastStroke.resolved === 'pressure' || lastStroke.speed > 21) && point.tick - lastStroke.tick < 54
    : lastStroke?.kind === 'stroke' && lastStroke.speed > 21 && point.tick - lastStroke.tick < 50;
  const serviceLabContact=isManualService(point.racketVersion) && point.events.some(e=>e.kind==='serve'&&e.tick===lastStroke?.tick);
  const lobFlight = enhanced && !serviceLabContact && lastStroke?.kind === 'stroke' && (lastStroke.action === 'lob' || lastStroke.resolved === 'finesse') && point.tick - lastStroke.tick < 70;
  const landing = guide === 'off' ? undefined : predictLanding(point);
  const ahead = guide === 'path' ? predictPath(point) : [];
  // A RAF can service several simulation steps. Retain the observed impact for
  // two ticks for visual follow-through, with the actual presented tick recorded.
  let strike: Extract<PracticeEvent, { kind: 'stroke' }> | undefined;
  let recentStroke: Extract<PracticeEvent, { kind: 'stroke' }> | undefined;
  const scanLimit = enhanced ? 11 : 2;
  for (let i = point.events.length - 1; i >= 0; i -= 1) {
    const event = point.events[i]!;
    if (point.tick - event.tick > scanLimit) break;
    if (event.kind === 'stroke') {
      recentStroke ??= event;
      if (point.tick - event.tick <= 2) strike ??= event;
    }
  }
  const serve = point.events.find(event => event.kind === 'serve');
  const exactTick = strike?.tick === point.tick;
  const glass = contacts.filter(ev => ev.surface === 'glass' && point.tick - ev.tick < 23).at(-1);
  // Brief physical compression on real stroke or floor contact (4 ticks, recovers to 1.0) when opted in.
  const latestFloor = enhanced ? contacts.filter(ev => ev.surface === 'floor' && point.tick - ev.tick < 4).at(-1) : undefined;
  const strokeAge = recentStroke ? point.tick - recentStroke.tick : 99;
  const floorAge = latestFloor ? point.tick - latestFloor.tick : 99;
  const contactAge = Math.min(strokeAge, floorAge);
  const ballSquash = enhanced ? (contactAge < 4 ? 0.8 + (contactAge / 4) * 0.2 : 1) : 0;
  const impactBurst = enhanced && recentStroke && strokeAge <= 10 ? (() => {
    const isStrong = recentStroke.resolved === 'pressure' || recentStroke.speed > 21 || recentStroke.action === 'smash';
    const isSoft = recentStroke.resolved === 'finesse' || recentStroke.action === 'lob';
    const strength = Math.max(0.28, Math.min(1, (recentStroke.speed - 8) / 22));
    return {
      x: recentStroke.x,
      y: recentStroke.y,
      z: recentStroke.z,
      progress: strokeAge / 10,
      color: isStrong ? '#ffd479' : isSoft ? '#a8e6ff' : '#fff6d6',
      strength: isStrong ? Math.max(0.75, strength) : strength,
    };
  })() : undefined;
  return {
    source: 'live-practice',
    coordinateMode: 'world-3d',
    ...(experience ? { readingDepth: true } : {}),
    framing: 'Cplus',
    phase: 0,
    pointIndex,
    strokeIndex: point.hits,
    shot: strike && serve?.tick === strike.tick ? 'serve' : strike?.action ?? '',
    activeActorId: strike?.actor ?? null,
    // Keep attribution through bounces and glass without extending the impact pose.
    ...(clubhousePresentation && premium && experience && !point.ready && !point.result && lastStroke?.kind === 'stroke'
      ? { lastHitterId: lastStroke.actor } : {}),
    ...(enhanced ? { authority: point.authority, visualMode } : {}),
    ...(aimPreview ? { aimPreview } : {}),
    isHoldingPoint: Boolean(point.result),
    ...(impactBurst ? { impactBurst } : {}),
    ...(strike ? { contact: {
      actorId: strike.actor, shot: serve?.tick === strike.tick ? 'serve' : strike.action, status: 'approximate' as const,
      isStrikeEvent: exactTick, nativeImpactTimestampRecorded: true, exactImpactMeasured: exactTick,
      measurementOrigin: 'live-kernel-tick' as const, contactPhase: 0.46,
      kernelContact: { tick: strike.tick, renderTick: point.tick, x: strike.x, y: strike.y, z: strike.z },
    } } : {}),
    actors: point.athletes.map(actor => {
      const hero = actor.id === 'alex';
      const equipment = hero ? exhibition?.equipment ?? DEFAULT_HERO_EQUIPMENT :
        actor.team === 'near' ? DEFAULT_PARTNER_EQUIPMENT : DEFAULT_RIVAL_EQUIPMENT;
      const displayName = (hero ? athleteIdentity?.name : undefined) ?? exhibition?.names?.[actor.id] ?? NAMES[locale][actor.id];
      const generatedCast=actor.team==='far'?exhibition?.generatedCast:undefined;
      const appearance = generatedCast?{identity:'unknown' as const,supported:false}:exhibition?.names ? resolveNativeActorIdentity(displayName, hero, actor.team) : { identity: actor.id, supported: true };
      const motion = loco.get(actor.id)!;
      // The kernel logs serve as a forehand stroke plus a separate serve event.
      // Select the underhand animation from the actual scheduled serving actor.
      const serving = point.serve?.server === actor.id && actor.stroke && (!serve || serve.tick === actor.stroke.impact);
      const preparing = !actor.stroke && !point.ready && (actor.preparation ?? 0) > 0.18 && !motion.moving && actor.preparationAction;
      const settledOutcomePose = ordinaryCourtFx && enhanced && Boolean(point.result) && point.result!.reason !== 'service_fault' && !actor.stroke
        ? (actor.team === point.result!.winner ? 'celebrate' : 'defeat')
        : undefined;
      const action = serving ? 'serve' : settledOutcomePose ?? (preparing || motion.action);
      const receiving = recentStroke && !point.ready && !point.result &&
        point.athletes.some(hitter => hitter.id === recentStroke.actor && hitter.team !== actor.team);
      const readyCompression = clubhousePresentation && action === 'ready' && !point.ready && !point.result
        ? Math.max((motion.plant ?? 0) * 0.065, receiving && !motion.moving ? receiverLoad(strokeAge) * 0.068 : 0)
        : undefined;
      let actionProgress = 0;
      let crouchPx = 0;
      if (actor.stroke) {
        const { start, impact, end } = actor.stroke;
        const regionalId = !generatedCast && !hero && actor.team === 'far' ? resolveRegionalIdentity(displayName) : undefined;
        const regionalBank = regionalId ? pack.regional?.[regionalId] : undefined;
        const { bank } = regionalBank
          ? { bank: regionalBank }
          : generatedCast?{bank:castBankFromPack(pack,resolveGeneratedCastVisualProfile(generatedCast.style,actor.id,displayName).baseBank)}:resolveIdentityActionBank(pack, appearance.identity, actor.team, equipment.jersey, equipment.wristband);
        const cp = bank[action].contactProgress;
        actionProgress = point.tick <= impact
          ? cp * Math.max(0, point.tick - start) / Math.max(1, impact - start)
          : cp + (1 - cp) * (point.tick - impact) / Math.max(1, end - impact);
        // Keep the authored contact frame. Decelerate the recovery after a confirmed
        // backhand only, never in anticipation or after a manual whiff.
        if (String(point.racketVersion) === 'racket-convergence-v1' && action === 'backhand' &&
            actor.stroke.madeContact && !reducedMotion && point.tick > impact) {
          const recovery = Math.min(1, (point.tick - impact) / Math.max(1, end - impact));
          actionProgress = cp + (1 - cp) * (1 - (1 - recovery) ** 1.45);
        }
        if (experience && !reducedMotion && actor.stroke.madeContact && !serving && point.tick > impact) {
          // The loaded sprite reaches the original contact frame. A rapid early
          // transfer and a short held finish expose the shot before returning to idle.
          const recovery = Math.min(1, (point.tick - impact) / Math.max(1, end - impact));
          const transfer = strokeRecovery(continuousCourt ? action : 'forehand', recovery);
          actionProgress = cp + (1 - cp) * transfer;
        }
        const overhead = action === 'smash' || action === 'bandeja';
        if (enhanced && !overhead) {
          // Grounded knee-bend load into contact, releasing smoothly through follow-through.
          const load = point.tick <= impact
            ? Math.sin((actionProgress / Math.max(0.15, cp)) * Math.PI * 0.5)
            : Math.max(0, 1 - (actionProgress - cp) / Math.max(0.2, 1 - cp));
          crouchPx = load * 2.5;
        }
      } else if (preparing) {
        const { bank } = generatedCast?{bank:castBankFromPack(pack,resolveGeneratedCastVisualProfile(generatedCast.style,actor.id,displayName).baseBank)}:resolveIdentityActionBank(pack, appearance.identity, actor.team, equipment.jersey, equipment.wristband);
        actionProgress = bank[action].contactProgress * 0.75 * (actor.preparation ?? 0);
        if (enhanced) crouchPx = Math.min(2.2, (actor.preparation ?? 0) * 2.2);
      }
      return {
        id: actor.id, identity: appearance.identity, identitySupported: appearance.supported, isHero: hero, displayName,...(generatedCast?{generatedCast}:{}),
        ...(hero && athleteIdentity?.name ? { customizedHeroName: true as const } : {}),
        ...(hero && athleteIdentity?.kitColor && athleteIdentity.kitColor !== 'original' ? { heroKitColor: athleteIdentity.kitColor } : {}),
        ...(hero && athleteIdentity?.look ? { heroLook: athleteIdentity.look } : {}),
        team: actor.team, handedness: 'right', position: { mode: 'world-3d', x: actor.x, z: actor.z, jumpY: 0 },
        action, actionProgress, stridePhase: motion.stridePhase,
        kinematics: { leanRad: motion.leanRad, crouchPx, shufflePx: clubhousePresentation && action === 'ready' ? 0 : motion.shufflePx,
          shuffleStep: clubhousePresentation && action === 'ready' && !point.ready && !point.result ? motion.shuffleStep : undefined,
          readyCompression, isPlanted: !motion.moving },
        equipment,
        ...(actor.stroke ? (() => {
          const target = predictStrike(point, actor, Boolean(serving && !serve));
          return target ? { strike: target } : {};
        })() : {}),
      };
    }),
    ball: {
      position: { mode: 'world-3d', x: point.ball.x, y: point.ball.y, z: point.ball.z },
      visible: !point.ready,
      squash: ballSquash,
      trailColor: guide === 'path' ? '#a1ead6' : powerful ? '#ffb070' : lobFlight ? '#b8f0ff' : '#fff3a6',
      trail: (guide === 'path' ? ahead : trail).map(p => ({ mode: 'world-3d' as const, ...p })),
    },
    floorBounces: enhanced ? [
      ...contacts.filter(ev => ev.surface === 'floor' && point.tick - ev.tick < 24)
        .map(ev => ({ x: ev.x, z: ev.z, progress: (point.tick - ev.tick) / 24, color: '#ffefac', kind: 'bounce' as const })),
      ...(aim && !premium ? [{ x: aim.x, z: aim.z, progress: 0.42, color: aim.gesture === 'pressure' ? '#ff9a5a' : aim.gesture === 'finesse' ? '#9ac8ff' : '#ffe08a', kind: 'aim' as const }] : []),
      ...(landing ? [{ x: landing.x, z: landing.z, progress: 0.25 + 0.35 * (1 - Math.min(1, landing.ticks / 90)), color: '#a1ead6', kind: 'landing' as const }] : []),
    ] : [
      ...contacts.filter(ev => ev.surface === 'floor' && point.tick - ev.tick < 24)
        .map(ev => ({ x: ev.x, z: ev.z, progress: (point.tick - ev.tick) / 24, color: '#ffefac' })),
      ...(aim ? [{ x: aim.x, z: aim.z, progress: 0.42, color: aim.gesture === 'pressure' ? '#ff9a5a' : aim.gesture === 'finesse' ? '#9ac8ff' : '#ffe08a' }] : []),
      ...(landing ? [{ x: landing.x, z: landing.z, progress: 0.3 + 0.2 * (1 - Math.min(1, landing.ticks / 90)), color: '#a1ead6' }] : []),
    ],
    glass: glass?.wall ? {
      active: true, plane: glass.wall,
      position: { mode: 'world-3d', x: glass.x, y: glass.y, z: glass.z },
      intensity: 1 - (point.tick - glass.tick) / 23,
    } : undefined,
  };
}
