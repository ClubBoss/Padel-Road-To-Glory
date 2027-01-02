import type { TechniqueIdV1 } from '../athleteMastery9/techniqueRegistryV1';
import { COURT_WORLD } from '../integratedMatch/courtProjection';
import { AT_NET } from '../careerWorld/netTime';
import { courtShot, seenRivalHabit, servingSide } from './courtLife';
import type { PracticeEvent, Style } from './simulation';

type Stroke = Extract<PracticeEvent, { kind: 'stroke' }>;

export function heldAimLane(x: number) {
  return x < -1 / 3 ? 'left' : x > 1 / 3 ? 'right' : 'middle';
}

const kph = (event: Stroke) => Math.round(event.speed * 3.6);

/** The stroke and pace come from contact. They say nothing about where the ball will land. */
export function manualContactReadout(event: Stroke, confirmed: boolean): string | undefined {
  if (!confirmed || event.actor !== 'alex' || !(event.incoming > 0)) return;
  const shot = courtShot(event);
  const placed = event.requested === 'pressure' && event.resolved === 'placed';
  return `${placed ? 'Placed ' + shot.toLowerCase() : shot} · ${kph(event)} km/h`;
}

/** An actual confirmed pressure downgrade should not be mistaken for the
 * original request. Show the resolved shot, never infer why or promise landing. */
export function manualPressureResolutionReadout(event:Stroke,confirmed:boolean):string|undefined {
  if(event.requested!=='pressure'||!event.resolved||event.resolved==='pressure')return;
  const resolved=manualContactReadout(event,confirmed);
  return resolved?'Pressure → '+resolved.toLowerCase():undefined;
}

export function observedCourtRival(event: Stroke, style: Style): string | undefined {
  if (servingSide(event.actor) !== 'far' || !(event.incoming > 0)) return;
  const shot = courtShot(event);
  if (style === 'attacking' && Math.abs(event.z) <= AT_NET && (shot === 'Volley' || shot === 'Smash')) {
    return `Net ${shot.toLowerCase()} · Try a deep lob`;
  }
  if (style === 'defensive' && event.action === 'lob') return 'Lob · Give yourself depth';
  if (style === 'balanced') return seenRivalHabit(event, style);
}

/** A tactical example from the actual frozen policy event, not a promise that its
 * intended corner was reached. Keep advice general and the observed choice clear. */
export function observedProfileAction(event: Stroke): string | undefined {
  if (servingSide(event.actor) !== 'far' || !(event.incoming > 0)) return;
  switch (event.rivalDecision) {
    case 'front_corner': return 'Short corner · Guard the front';
    case 'deep_corner': return 'Deep corner · Use the glass';
    case 'pressure_lob': return 'Pressure lob · Watch your depth';
    case 'bandeja': return 'Bandeja · Recover your position';
    case 'smash': return 'Smash · Cover the next ball';
  }
}

/** A direct landing belongs to the previous stroke only until another racket contact
 * or surface intervenes. Whiffs and coverage events do not touch the ball. */
function cleanFarBounce(event: PracticeEvent | undefined): event is Extract<PracticeEvent, { kind: 'surface' }> {
  return event?.kind === 'surface' && event.surface === 'floor' && event.team === 'far';
}

export function partnerLandingReadout(events: readonly PracticeEvent[], index: number): string | undefined {
  if (!cleanFarBounce(events[index])) return;
  for (let i = index - 1; i >= 0; i--) {
    const event = events[i]!;
    if (event.kind === 'stroke') {
      if (event.actor === 'mateo' && event.incoming > 0) return `${courtShot(event)} landed`;
      return;
    }
    if (event.kind === 'surface' || event.kind === 'point' || event.kind === 'serve') return;
  }
}

type CourtPosition = { x: number; z: number };
export type PracticePlacement = {
  target: CourtPosition;
  observed: { kind: 'bounce' | 'reply'; point: CourtPosition };
};

function inFarHalf(p: CourtPosition) {
  return Number.isFinite(p.x) && Number.isFinite(p.z) &&
    Math.abs(p.x) <= COURT_WORLD.HALF_W && p.z < 0 && p.z >= -COURT_WORLD.HALF_L;
}

function firstOwnReturn(events: readonly PracticeEvent[]) {
  const first = events.findIndex(event => event.kind === 'stroke' && event.actor === 'alex' && event.incoming > 0);
  const stroke = events[first];
  if (stroke?.kind !== 'stroke') return;
  const outcome = events.find((event, i) => i > first &&
    (event.kind === 'surface' || event.kind === 'stroke' || event.kind === 'point' || event.kind === 'serve'));
  return { stroke, outcome };
}

/** Only report a directly observed first bounce or rival interception from a
 * matching aim. An interruption, automatic shot or downgraded command is not
 * a measurable aim-to-landing comparison. */
export function firstPracticePlacement(events: readonly PracticeEvent[]): PracticePlacement | undefined {
  const first = firstOwnReturn(events);
  if (!first) return;
  const { stroke, outcome } = first;
  const target = stroke.target;
  if (!stroke.requested || stroke.requested !== stroke.resolved || !target || !inFarHalf(target)) return;
  if (cleanFarBounce(outcome) && inFarHalf(outcome)) {
    return { target, observed: { kind: 'bounce', point: { x: outcome.x, z: outcome.z } } };
  }
  if (outcome?.kind === 'stroke' && servingSide(outcome.actor) === 'far' && outcome.incoming > 0 && inFarHalf(outcome)) {
    return { target, observed: { kind: 'reply', point: { x: outcome.x, z: outcome.z } } };
  }
}

type PracticeContact = { shot: string; kph: number; aimError?: number } | { miss: string };

export function firstPracticeContact(events: readonly PracticeEvent[]): PracticeContact | undefined {
  const first = firstOwnReturn(events);
  if (!first) {
    const miss = events.find(event => event.kind === 'whiff' && event.actor === 'alex');
    if (miss?.kind === 'whiff') return { miss: miss.reason === 'unreachable' ? 'Ball out of reach' : 'Ball not playable' };
    return;
  }
  const { stroke, outcome } = first;
  const aim = stroke.requested && stroke.requested === stroke.resolved ? stroke.target : undefined;
  return {
    shot: courtShot(stroke),
    kph: kph(stroke),
    ...(aim && cleanFarBounce(outcome) ? { aimError: Math.hypot(outcome.x - aim.x, outcome.z - aim.z) } : {}),
  };
}

export function practiceContactText(contact: PracticeContact): string {
  if ('miss' in contact) return contact.miss;
  const gap = contact.aimError === undefined ? '' : ` · Bounce ${contact.aimError.toFixed(1)} m from aim`;
  return `${contact.shot} · ${contact.kph} km/h${gap}`;
}

/** Show the speed of the stroke carrying the actual technique marker. */
export function practiceTechniqueContact(events: readonly PracticeEvent[], focus: TechniqueIdV1): number | undefined {
  const hit = events.find(event => event.kind === 'stroke' && event.actor === 'alex' &&
    event.incoming > 0 && event.technique === focus);
  if (hit?.kind === 'stroke') return kph(hit);
}
