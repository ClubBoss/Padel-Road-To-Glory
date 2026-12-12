import { DEFAULT_HERO_EQUIPMENT, DEFAULT_PARTNER_EQUIPMENT, DEFAULT_RIVAL_EQUIPMENT, resolveNativeActorIdentity, type EquipmentLoadout } from '../integratedMatch/contract';
import type { MatchRenderFrame } from '../integratedMatch/PadelMatchRenderer';
import { resolveIdentityActionBank, type PadelSpritePack } from '../integratedMatch/spriteAtlas';
import { advanceBall } from './ball';
import type { Locomotion } from './locomotion';
import { type PracticePoint, type PracticeEvent, STEP } from './simulation';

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
  const latest = point.events.at(-1);
  const strike = latest?.kind === 'stroke' && latest.tick === point.tick ? latest : undefined;
  const glass = contacts.filter(ev => ev.surface === 'glass' && point.tick - ev.tick < 23).at(-1);
  return {
    source: 'live-practice',
    coordinateMode: 'world-3d',
    framing: 'Cplus',
    phase: 0,
    pointIndex,
    strokeIndex: point.hits,
    shot: strike?.action ?? '',
    activeActorId: strike?.actor ?? null,
    isHoldingPoint: Boolean(point.result),
    actors: point.athletes.map(actor => {
      const hero = actor.id === 'alex';
      const equipment = hero ? exhibition?.equipment ?? DEFAULT_HERO_EQUIPMENT :
        actor.team === 'near' ? DEFAULT_PARTNER_EQUIPMENT : DEFAULT_RIVAL_EQUIPMENT;
      const displayName = exhibition?.names[actor.id] ?? NAMES[locale][actor.id];
      const appearance = exhibition ? resolveNativeActorIdentity(displayName, hero, actor.team) : { identity: actor.id, supported: true };
      const motion = loco.get(actor.id)!;
      const action = motion.action;
      let actionProgress = 0;
      if (actor.stroke) {
        const { start, impact, end } = actor.stroke;
        const { bank } = resolveIdentityActionBank(pack, appearance.identity, actor.team, equipment.jersey, equipment.wristband);
        const cp = bank[action].contactProgress;
        actionProgress = point.tick <= impact
          ? cp * (point.tick - start) / (impact - start)
          : cp + (1 - cp) * (point.tick - impact) / (end - impact);
      }
      return {
        id: actor.id, identity: appearance.identity, identitySupported: appearance.supported, isHero: hero, displayName,
        team: actor.team, handedness: 'right', position: { mode: 'world-3d', x: actor.x, z: actor.z, jumpY: 0 },
        action, actionProgress, stridePhase: motion.stridePhase,
        kinematics: { leanRad: motion.leanRad, crouchPx: 0, isPlanted: !motion.moving },
        equipment,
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
