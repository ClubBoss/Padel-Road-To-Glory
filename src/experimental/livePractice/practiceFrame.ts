import { COURT_WORLD } from '../integratedMatch/courtProjection';
import { DEFAULT_HERO_EQUIPMENT, DEFAULT_PARTNER_EQUIPMENT, DEFAULT_RIVAL_EQUIPMENT, resolveNativeActorIdentity, type EquipmentLoadout } from '../integratedMatch/contract';
import type { MatchRenderFrame } from '../integratedMatch/PadelMatchRenderer';
import { resolveIdentityActionBank, type PadelSpritePack } from '../integratedMatch/spriteAtlas';
import { advanceBall } from './ball';
import type { Locomotion } from './locomotion';
import { type Athlete, type PracticePoint, type PracticeEvent, reachOf, STEP } from './simulation';

export type ContactEvent = Extract<PracticeEvent, { kind: 'surface' }>;

const NAMES = {
  en: { alex: 'Alex', mateo: 'Mateo', mia: 'Mia', leo: 'Leo' },
  ru: { alex: 'Алекс', mateo: 'Матео', mia: 'Мия', leo: 'Лео' },
} as const;

/** Where an unbounced ball will first touch the floor, so its landing can be read before it arrives. */
export function predictLanding(point: PracticePoint): { x: number; z: number; ticks: number } | undefined {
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
export function predictStrike(point: PracticePoint, actor: Athlete, serving: boolean): MatchRenderFrame['actors'][number]['strike'] {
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

/** Explicit prediction (optional): the ball's next 0.7 s of flight, sampled every 3 ticks. */
export function predictPath(point: PracticePoint): Array<{ x: number; y: number; z: number }> {
  if (point.ready || point.result) return [];
  const probe = { ...point.ball };
  const path = [{ x: probe.x, y: probe.y, z: probe.z }];
  for (let i = 0; i < 14; i += 1) {
    if (advanceBall(probe, STEP * 3)) break;
    path.push({ x: probe.x, y: probe.y, z: probe.z });
  }
  return path;
}

export function practiceFrame(point: PracticePoint, pointIndex: number, pack: PadelSpritePack,
  contacts: readonly ContactEvent[], locale: keyof typeof NAMES,
  loco: ReadonlyMap<string, Locomotion>, trail: ReadonlyArray<{ x: number; y: number; z: number }> = [], guide: BallGuide = 'landing', exhibition?: { names: Record<keyof typeof NAMES.en, string>; equipment: EquipmentLoadout }): MatchRenderFrame {
  const aim = point.aimPreview();
  // Trail warms only while a genuinely fast shot (real simulated ball speed) is in flight.
  const lastStroke = [...point.events].reverse().find(ev => ev.kind === 'stroke');
  const powerful = lastStroke?.kind === 'stroke' && lastStroke.speed > 21 && point.tick - lastStroke.tick < 50;
  const landing = guide === 'off' ? undefined : predictLanding(point);
  const ahead = guide === 'path' ? predictPath(point) : [];
  // A RAF can service several simulation steps. Retain the observed impact for
  // two ticks for visual follow-through, with the actual presented tick recorded.
  let strike: Extract<PracticeEvent, { kind: 'stroke' }> | undefined;
  for (let i = point.events.length - 1; i >= 0; i -= 1) {
    const event = point.events[i]!;
    if (point.tick - event.tick > 2) break;
    if (event.kind === 'stroke') { strike = event; break; }
  }
  const serve = point.events.find(event => event.kind === 'serve');
  const exactTick = strike?.tick === point.tick;
  const glass = contacts.filter(ev => ev.surface === 'glass' && point.tick - ev.tick < 23).at(-1);
  return {
    source: 'live-practice',
    coordinateMode: 'world-3d',
    framing: 'Cplus',
    phase: 0,
    pointIndex,
    strokeIndex: point.hits,
    shot: strike && serve?.tick === strike.tick ? 'serve' : strike?.action ?? '',
    activeActorId: strike?.actor ?? null,
    isHoldingPoint: Boolean(point.result),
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
      const displayName = exhibition?.names[actor.id] ?? NAMES[locale][actor.id];
      const appearance = exhibition ? resolveNativeActorIdentity(displayName, hero, actor.team) : { identity: actor.id, supported: true };
      const motion = loco.get(actor.id)!;
      // The kernel logs serve as a forehand stroke plus a separate serve event.
      // Select the underhand animation from the actual scheduled serving actor.
      const serving = point.serve?.server === actor.id && actor.stroke && (!serve || serve.tick === actor.stroke.impact);
      const preparing = !actor.stroke && !point.ready && (actor.preparation ?? 0) > 0.18 && !motion.moving && actor.preparationAction;
      const action = serving ? 'serve' : preparing || motion.action;
      let actionProgress = 0;
      if (actor.stroke) {
        const { start, impact, end } = actor.stroke;
        const { bank } = resolveIdentityActionBank(pack, appearance.identity, actor.team, equipment.jersey, equipment.wristband);
        const cp = bank[action].contactProgress;
        actionProgress = point.tick <= impact
          ? cp * Math.max(0, point.tick - start) / Math.max(1, impact - start)
          : cp + (1 - cp) * (point.tick - impact) / Math.max(1, end - impact);
      } else if (preparing) {
        const { bank } = resolveIdentityActionBank(pack, appearance.identity, actor.team, equipment.jersey, equipment.wristband);
        actionProgress = bank[action].contactProgress * 0.75 * (actor.preparation ?? 0);
      }
      return {
        id: actor.id, identity: appearance.identity, identitySupported: appearance.supported, isHero: hero, displayName,
        team: actor.team, handedness: 'right', position: { mode: 'world-3d', x: actor.x, z: actor.z, jumpY: 0 },
        action, actionProgress, stridePhase: motion.stridePhase,
        kinematics: { leanRad: motion.leanRad, crouchPx: 0, isPlanted: !motion.moving },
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
      squash: 0,
      trailColor: guide === 'path' ? '#a1ead6' : powerful ? '#ffb070' : '#fff3a6',
      trail: (guide === 'path' ? ahead : trail).map(p => ({ mode: 'world-3d' as const, ...p })),
    },
    floorBounces: [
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
