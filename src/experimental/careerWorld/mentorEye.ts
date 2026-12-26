import type { PrimaryAxisId } from '../../core/types';
import { formValue, type WorldBlock } from './model';

/**
 * A mentor notices what has changed in the player's own hands: the first five sets on court still in memory against the
 * last five. Each watches one thing, and says nothing while the number has not clearly moved. English only for now.
 */
export const SPAN = 5;
export type Growth = Readonly<{ axis: PrimaryAxisId; from: number; to: number }>;
/** Mistakes and stretched balls are told out of a hundred shots, so fewer is better; the speed of the ball in km/h. */
const read = (rows: WorldBlock['form'], axis: PrimaryAxisId) => { const v = formValue(rows, axis); return v === undefined ? undefined : Math.round(axis === 'power' ? v : 100 - v); };
export function growthOf(world: Pick<WorldBlock, 'form'>, axis: PrimaryAxisId): Growth | undefined {
  if (world.form.length < SPAN * 2) return undefined;
  const from = read(world.form.slice(0, SPAN), axis), to = read(world.form.slice(-SPAN), axis);
  if (from === undefined || to === undefined) return undefined;
  return (axis === 'power' ? to >= from * 1.05 && to - from >= 3 : from - to >= 2 && to <= from * .85) ? { axis, from, to } : undefined;
}
type Say = (from: number, to: number) => string;
/** Elena counts mistakes, Sofia watches the legs, Marco listens to the ball, and Lucas has all three in the notebook. */
const EYES: readonly Readonly<Partial<Record<PrimaryAxisId, Say>>>[] = [
  { control: (a, b) => `You used to miss ${a} balls in a hundred. Now ${b}. I stopped closing my eyes.` },
  { agility: (a, b) => `You were late for ${a} balls in a hundred. Now ${b}. Somebody found their legs.` },
  { control: (a, b) => `Misses in a hundred shots: ${a} before, ${b} now. I drew you a graph.`,
    agility: (a, b) => `Late for ${a} balls in a hundred, now for ${b}. I checked it twice.`,
    power: (a, b) => `Your average shot: ${a} km/h before, ${b} now. The notebook is impressed.` },
  { power: (a, b) => `Your average shot was ${a} km/h. Now it is ${b}. I can hear it from the car park.` },
];
export function mentorNotice(world: Pick<WorldBlock, 'form'>, mentor: number): string | undefined {
  const eye = EYES[mentor];
  if (!eye) return undefined;
  const best = (Object.keys(eye) as PrimaryAxisId[]).flatMap(axis => growthOf(world, axis) ?? []).sort((a, b) => Math.abs(b.to - b.from) / b.from - Math.abs(a.to - a.from) / a.from)[0];
  return best && eye[best.axis]!(best.from, best.to);
}
