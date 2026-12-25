import { onCurrentCourt } from './wholeCourt';
import { RACKET_SPORTING_CHOICE_CAREER_V1, type Athlete, type PracticeEvent } from './simulation';

const blockedKeys = ['proof', 'offline', 'localoffline', 'mode', 'seed', 'entry', 'savekey', 'cup', 'arena', 'courtBallGap3', 'courtBallOnset1', 'reachPrep1'];
export function reachPrepFeedbackEnabled(url: Pick<URL, 'hostname' | 'pathname' | 'searchParams'>) {
  const { hostname, pathname, searchParams } = url;
  if ((hostname !== '127.0.0.1' && hostname !== 'localhost') ||
      searchParams.getAll('a633').length !== 1 || searchParams.get('a633') !== '1') return false;
  if (pathname === '/playtest') return !blockedKeys.some(key => searchParams.has(key));
  // Only the exact existing read-only rehearsal; no injected layout, seed or sporting controls.
  if (pathname !== '/practice/live') return false;
  const rehearsal = searchParams.get('rehearsal');
  if (rehearsal !== 'glass' && rehearsal !== 'overhead') return false;
  const expected = {a633:'1',wave3:'physical-v1',setup:'intermediate',capability:'2',mode:'scenario',rehearsal};
  return Object.entries(expected).every(([key,value]) => searchParams.getAll(key).length === 1 && searchParams.get(key) === value) &&
    [...searchParams.keys()].every(key => Object.hasOwn(expected,key) || key === 'lang' &&
      searchParams.getAll('lang').length === 1 && ['en','ru'].includes(searchParams.get('lang') ?? ''));
}

/** UI admission from the frozen career adapter and actual selected execution.
 * The caller already scoped the mounted ordinary Live route; this is never a URL switch. */
export function isA633CareerFeedback(input: { ordinary: boolean; execution: unknown; frozen: unknown }): boolean {
  if (!input.ordinary || !input.frozen || typeof input.frozen !== 'object') return false;
  const setup = input.frozen as { a633CareerV1?: unknown; staminaCareerV1?: unknown; champion?: unknown; bo3Leg?: unknown; unifiedAlphaV1?: unknown; manualServiceCareerV1?:unknown };
  if (setup.unifiedAlphaV1 === 1 ? input.execution !== (setup.a633CareerV1===2?(setup.manualServiceCareerV1===6?RACKET_SPORTING_CHOICE_CAREER_V1:setup.manualServiceCareerV1===5?'racket-d23-rpg-stamina-a633-techniques-manual-catalogue-1':setup.manualServiceCareerV1===4?'racket-d23-rpg-stamina-a633-techniques-manual-glass-1':setup.manualServiceCareerV1===3?'racket-d23-rpg-stamina-a633-techniques-service-rules-3':setup.manualServiceCareerV1===2?'racket-d23-rpg-stamina-a633-techniques-service-fence-2':setup.manualServiceCareerV1===1?'racket-d23-rpg-stamina-a633-techniques-manual-service-1':'racket-d23-rpg-stamina-a633-techniques-2'):'racket-d23-rpg-stamina-a633-techniques-1')
    : setup.a633CareerV1!==1 || input.execution !== 'racket-d23-rpg-stamina-a633-1') return false;
  return (setup.a633CareerV1 === 1 || setup.a633CareerV1 === 2) && setup.staminaCareerV1 === 1 && onCurrentCourt(setup) && setup.bo3Leg === undefined;
}

export function a633CareerRiskVisible(input: {
  active: boolean; phase: string; pace: number; menu: boolean; priority: boolean; hasRisk: boolean;
}) {
  return input.active && input.phase === 'ended' && input.pace === 1 && !input.menu && !input.priority && input.hasRisk;
}

// A pose is earned prep, not how long the finger has been down or how hard the shot will be.
export function heldPreparationVisible(input: {
  phase?: 'holding' | 'committed' | 'release';
  hasCurrentAim: boolean;
  preparation?: number;
}) {
  return input.phase === 'holding' && input.hasCurrentAim &&
    Number.isFinite(input.preparation) && input.preparation! > 0;
}

/** The engine owns the mobility multiplier. The HUD only reports an active
 * penalty during an actual Manual hold, never inferred from the meter. */
export function a633HoldingSlowsMovement(input: {
  career: boolean; held: boolean; preparationMobility?: number;
}): boolean {
  const value = input.preparationMobility;
  return input.career && input.held && value !== undefined && Number.isFinite(value) && value > 0 && value < 1;
}

export function preparationTenth(preparation?: number): number | undefined {
  if (preparation === undefined || !Number.isFinite(preparation) || preparation < 0 || preparation > 1) return;
  return Math.round(preparation * 10);
}

export function heldPreparationAim(y: number | undefined): 'lob' | 'pressure' | undefined {
  return y && Number.isFinite(y) ? y > 0 ? 'lob' : 'pressure' : undefined;
}

export type ReachPrepCue = 'preparing' | 'committed' | 'contact';
export function reachPrepCue(input: {
  tick: number;
  stroke: Athlete['stroke'];
  events: readonly PracticeEvent[];
  visibleAfter: number;
}): ReachPrepCue | undefined {
  const { tick, stroke, events, visibleAfter } = input;
  if (!stroke) return;
  if (tick < stroke.impact) return stroke.explicit ? 'committed' : 'preparing';
  if (!stroke.madeContact || stroke.impact <= visibleAfter || tick >= stroke.end) return;
  for (let i = events.length - 1; i >= 0 && events[i]!.tick >= stroke.impact; --i) {
    const event = events[i]!;
    if (event.kind !== 'stroke') continue;
    // The exact latest contact owns the label; serves are not rally contacts.
    return event.actor === 'alex' && event.tick === stroke.impact && event.incoming > 0 ? 'contact' : undefined;
  }
}

export function visibleReachPrepCue(input: {
  phase: string;
  pace: number;
  cue?: ReachPrepCue;
  priority?: string;
  hold: boolean;
  release: boolean;
  fastTouch: boolean;
  rallyCounter: boolean;
  changeover: boolean;
  menu: boolean;
}) {
  return input.phase === 'live' && input.pace === 1 && !input.priority && !input.hold && !input.release &&
    !input.fastTouch && !input.rallyCounter && !input.changeover && !input.menu ? input.cue : undefined;
}


/** The existing overhead exercise reports only Alex's first real sporting contact. */
export function preparedOverheadContact(events: readonly PracticeEvent[]): 'smash' | 'bandeja' | undefined {
  for (const event of events) {
    if (event.kind !== 'stroke' || event.actor !== 'alex' || event.incoming <= 0) continue;
    return (event.action === 'smash' || event.action === 'bandeja') &&
      Number.isFinite(event.preparation) && event.preparation! > 0 ? event.action : undefined;
  }
}
