import { academyShotFeed } from './academyShotMastery';
import { shotDrillSetup } from './shotDrillSetup';
import type { ShotDrill } from './ShotDrillResult';
import { PracticePoint, RACKET_COORDINATION_V1, type ActorId, type ScenarioId } from './simulation';

/** The real start of a drill: where the four players stand and how the ball comes to Alex. Read from the same fixed
 * feed the court plays, on a throwaway point that saves nothing. */
export type FeedPoint = Readonly<{ x: number; y: number; z: number }>;
export type FeedPreview = Readonly<{
  players: readonly Readonly<{ id: ActorId; x: number; z: number }>[];
  /** From the first moving ball to the contact. */
  path: readonly FeedPoint[];
  contact: FeedPoint;
  /** Floor and glass touches before the contact, in order. */
  touches: readonly Readonly<FeedPoint & { surface: 'floor' | 'glass' }>[];
}>;

export const academyFeed = (drill: ShotDrill): ScenarioId => drill === 'glass' ? 'glass' : drill === 'volley' ? 'prep_volley' : academyShotFeed(drill);

const cache = new Map<ShotDrill, FeedPreview>();
export function feedPreview(drill: ShotDrill): FeedPreview {
  const known = cache.get(drill);
  if (known) return known;
  const { setup, builds } = shotDrillSetup();
  const point = new PracticePoint(academyFeed(drill), undefined, setup.styles, builds, 'near', undefined, RACKET_COORDINATION_V1);
  const players = point.athletes.map(({ id, x, z }) => ({ id, x, z }));
  const at = (): FeedPoint => ({ x: point.ball.x, y: point.ball.y, z: point.ball.z });
  const start = at(), path: FeedPoint[] = [start];
  const hit = () => point.events.find(e => e.kind === 'stroke' && e.actor === 'alex');
  while (!point.result && point.tick < 600 && !hit()) {
    point.step(null, null);
    const now = at(), last = path[path.length - 1]!;
    // The ball waits in the hand before it flies: keep only movement.
    if (Math.hypot(now.x - last.x, now.y - last.y, now.z - last.z) > .25) path.push(now);
  }
  const stroke = hit();
  const contact = stroke?.kind === 'stroke' ? { x: stroke.x, y: stroke.y, z: stroke.z } : at();
  const touches = point.events.flatMap(e => e.kind === 'surface' && (e.surface === 'floor' || e.surface === 'glass') && (!stroke || e.tick < stroke.tick)
    ? [{ x: e.x, y: e.y, z: e.z, surface: e.surface }] : []);
  // The touches are the corners of the flight: put them in order so the drawn line reaches the floor and the glass.
  const flight = [...path.slice(0, -1), contact];
  for (const touch of touches) {
    let best = 1, cost = Infinity;
    for (let i = 1; i < flight.length; i++) {
      const a = flight[i - 1]!, b = flight[i]!;
      const detour = Math.hypot(a.x - touch.x, a.z - touch.z) + Math.hypot(b.x - touch.x, b.z - touch.z) - Math.hypot(a.x - b.x, a.z - b.z);
      if (detour < cost) { cost = detour; best = i; }
    }
    flight.splice(best, 0, touch);
  }
  const preview: FeedPreview = { players, path: flight, contact, touches };
  cache.set(drill, preview);
  return preview;
}
