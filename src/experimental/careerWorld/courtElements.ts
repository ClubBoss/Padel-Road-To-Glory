import type { PracticeEvent } from '../livePractice/simulation';
import type { TechniqueIdV1 } from '../athleteMastery9/techniqueRegistryV1';

/**
 * The four elements as they look on court. An element is seen where it is really at work: on a learned technique that was played, and
 * as the tint of the hero's own strokes when their talents lean clearly to one side. Drawing only, nothing here changes a shot.
 */
export type CourtElement = 'fire' | 'air' | 'water' | 'earth';
const OF_TECHNIQUE: Readonly<Record<TechniqueIdV1, CourtElement>> = {
  flat_drive: 'fire', overhead_finish: 'fire', net_rush: 'air', glass_counter: 'air', soft_angle: 'water', patient_bandeja: 'water', reset_lob: 'earth',
};
export type ElementLook = Readonly<{ trail: string; bits: readonly string[];
  /** How the bits behave: pull of the ground, how long they live in ms, how many leave the ball each second. */ fall: number; life: number; rate: number }>;
export const ELEMENT_LOOK: Readonly<Record<CourtElement, ElementLook>> = {
  fire: { trail: '#ff7a3d', bits: ['#ffd36b', '#ff9540', '#ff5a34'], fall: -.28, life: 420, rate: 34 },
  air: { trail: '#d8fff1', bits: ['#ffffff', '#b8f5e2'], fall: -.04, life: 520, rate: 22 },
  water: { trail: '#4db8ff', bits: ['#9fdcff', '#4db8ff', '#e6f7ff'], fall: .75, life: 460, rate: 30 },
  earth: { trail: '#d9a15c', bits: ['#c98d4b', '#8f6236', '#ecd0a0'], fall: 1.1, life: 520, rate: 26 },
};

/** The element of a stroke that used a learned technique. */
export function strokeElement(e: Extract<PracticeEvent, { kind: 'stroke' }>): CourtElement | undefined {
  if (e.technique) return OF_TECHNIQUE[e.technique];
  return e.softAngle ? 'water' : e.tendency ? 'air' : undefined;
}
/** Two talent points ahead of both others is a lean one can speak of. An even athlete has no element of their own. */
export function leadingElement(ranks?: Readonly<{ power: number; agility: number; control: number }>): CourtElement | undefined {
  if (!ranks) return undefined;
  const [first, second] = ([['fire', ranks.power], ['air', ranks.agility], ['water', ranks.control]] as const).slice().sort((a, b) => b[1] - a[1]);
  return first![1] - second![1] >= 2 ? first![0] : undefined;
}
