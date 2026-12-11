import { DEFAULT_HERO_EQUIPMENT, DEFAULT_PARTNER_EQUIPMENT, DEFAULT_RIVAL_EQUIPMENT } from '../integratedMatch/contract';
import type { MatchRenderFrame } from '../integratedMatch/PadelMatchRenderer';
import { resolveIdentityActionBank, type PadelSpritePack } from '../integratedMatch/spriteAtlas';
import { type PracticePoint, type PracticeEvent } from './simulation';

export type ContactEvent = Extract<PracticeEvent, { kind: 'surface' }>;

const NAMES = {
  en: { alex: 'Alex', mateo: 'Mateo', mia: 'Mia', leo: 'Leo' },
  ru: { alex: 'Алекс', mateo: 'Матео', mia: 'Мия', leo: 'Лео' },
} as const;

export function practiceFrame(point: PracticePoint, pointIndex: number, pack: PadelSpritePack,
  contacts: readonly ContactEvent[], locale: keyof typeof NAMES): MatchRenderFrame {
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
      const equipment = hero ? DEFAULT_HERO_EQUIPMENT :
        actor.team === 'near' ? DEFAULT_PARTNER_EQUIPMENT : DEFAULT_RIVAL_EQUIPMENT;
      const moving = Math.hypot(actor.vx, actor.vz) > 0.35;
      const action = actor.stroke?.action ?? (moving ? (actor.vx < 0 ? 'run_left' : 'run_right') : 'ready');
      let actionProgress = 0;
      if (actor.stroke) {
        const { start, impact, end } = actor.stroke;
        const { bank } = resolveIdentityActionBank(pack, actor.id, actor.team, equipment.jersey, equipment.wristband);
        const cp = bank[action].contactProgress;
        actionProgress = point.tick <= impact
          ? cp * (point.tick - start) / (impact - start)
          : cp + (1 - cp) * (point.tick - impact) / (end - impact);
      }
      return {
        id: actor.id, identity: actor.id, identitySupported: true, isHero: hero, displayName: NAMES[locale][actor.id],
        team: actor.team, handedness: 'right', position: { mode: 'world-3d', x: actor.x, z: actor.z, jumpY: 0 },
        action, actionProgress, stridePhase: actor.stride * 4,
        kinematics: { leanRad: actor.vx * 0.009, crouchPx: 0, isPlanted: !moving },
        equipment,
      };
    }),
    ball: {
      position: { mode: 'world-3d', x: point.ball.x, y: point.ball.y, z: point.ball.z },
      visible: !point.ready,
      squash: 0,
      trailColor: '#fff3a6',
      trail: [],
    },
    floorBounces: contacts.filter(ev => ev.surface === 'floor' && point.tick - ev.tick < 24)
      .map(ev => ({ x: ev.x, z: ev.z, progress: (point.tick - ev.tick) / 24, color: '#ffefac' })),
    glass: glass?.wall ? {
      active: true, plane: glass.wall,
      position: { mode: 'world-3d', x: glass.x, y: glass.y, z: glass.z },
      intensity: 1 - (point.tick - glass.tick) / 23,
    } : undefined,
  };
}
