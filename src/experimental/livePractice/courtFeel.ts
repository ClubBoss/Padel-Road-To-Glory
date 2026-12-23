import { COURT_WORLD } from '../integratedMatch/courtProjection';
import { netTopHeightAtX } from '../integratedMatch/trajectoryModel';
import type { MatchRenderFrame } from '../integratedMatch/PadelMatchRenderer';
import type { BallGuide } from './practiceFrame';
import type { PracticeEvent, PracticePoint } from './simulation';
import { observedPairCover } from './observedPairCover';
import { appliedSoftAngle } from './clubhouseLiveCue';
import { RACKET_CONTACT_COLOR } from '../integratedMatch/observedCourtGlyph';
import { baselineTone, racketContactAccent } from './sportingFeedback';
import { settledCourtMark } from './settledCourtMark';

// Opt-in, disposable Playtest. No effect on the input stream or sporting record.
export function courtFeelEnabled(playtest: boolean | undefined, query: URLSearchParams) {
  return Boolean(playtest && query.get('finish') === '1' && query.get('beta') === '1');
}

/** Historical controls stay on their original presentation even under unrelated query parameters. */
export function wave1CourtReadabilityEnabled(playtest: boolean | undefined, query: URLSearchParams) {
  const flags = ['finish', 'beta', 'living', 'integrity', 'legacies', 'convergence', 'closure',
    'experience', 'quickwins', 'premium2', 'complete', 'grand', 'floors', 'wave1'];
  return Boolean(playtest && flags.every(flag => query.get(flag) === '1'));
}

/** Continuous presentation never replaces the older Wave 1 when its flag is absent. */
export function continuousCourtPresentationEnabled(playtest: boolean | undefined, query: URLSearchParams) {
  return wave1CourtReadabilityEnabled(playtest, query) && query.get('continuous') === '1';
}

/** Isolated career renderer comparison; never apply to reference/legacy routes. */
export const ballOnsetContrastEnabled = (query: URLSearchParams, pathname: string, eligible: boolean) =>
  eligible && /^\/playtest\/?$/.test(pathname) && query.getAll('courtBallOnset1').length === 1 && query.get('courtBallOnset1') === '1';

export function courtTone(event: PracticeEvent, attempt?: number) {
  if (event.kind === 'stroke' && event.action !== 'lob') return event.speed > 24 ? 'smash' : 'racket';
  return baselineTone(event, attempt);
}

/** A quiet serve, brief routine contacts and a selective accent. Only observed
 * outgoing flights get colour; never tint a forecast or infer a point winner. */
export function courtFeel(frame: MatchRenderFrame, point: Pick<PracticePoint, 'tick' | 'events'> & Partial<Pick<PracticePoint, 'athletes'>>,
  guide: BallGuide, reduced: boolean, wave1Readability = false, continuousPresentation = false, ballOnsetContrast = false, expressiveContacts = false, ordinaryGlassContinuity = false, settledMarks = false): MatchRenderFrame {
  let stroke: Extract<PracticeEvent, { kind: 'stroke' }> | undefined;
  for (let i = point.events.length - 1; i >= 0; i--) {
    const event = point.events[i]!;
    if (point.tick - event.tick >= 36 || event.kind === 'surface' || event.kind === 'point') break;
    if (event.kind === 'stroke') { stroke = event; break; }
  }
  // A serve reports a stroke with zero incoming velocity. Pressure request ≠ pace.
  const returning = stroke && stroke.incoming > 0 ? stroke : undefined;
  const attack = returning && returning.speed > 24;
  const recovery = returning && returning.offGlass && returning.stretch >= 0.7;
  const softAngle = Boolean(continuousPresentation && frame.visualMode === 'premium-v1' && returning && appliedSoftAngle(returning));
  const accent = softAngle ? '#a8f1da' : attack ? '#ff9957' : recovery ? '#80eaff' : undefined;
  const burst = frame.impactBurst;
  const path = guide === 'path';
  const trackedFlight = continuousPresentation && frame.visualMode === 'premium-v1';
  const racketAccent = expressiveContacts && returning ? racketContactAccent(returning) : undefined;
  const flightColor = (racketAccent && RACKET_CONTACT_COLOR[racketAccent]) ?? accent ?? (trackedFlight && returning?.action === 'lob' ? '#b8f0ff' : '#fff3a6');
  const samples = reduced ? 4 : racketAccent === 'touch' ? 6 : racketAccent === 'recovery' ? 8
    : softAngle ? 7 : accent ? 11 : 7;
  // Event receipt, not forecast. Primary observed mark plus an optional
  // close-succession partner mark for rapid racket/glass or ordinary floor/glass
  // sequences. Never add more than one secondary observed event.
  const observed = wave1Readability ? observedCourtMark(point, trackedFlight && !frame.isHoldingPoint) : undefined;
  const secondaryObserved = wave1Readability && observed
    ? (ordinaryGlassContinuity && trackedFlight && !frame.isHoldingPoint && observed.kind === 'glass'
      ? precedingFloorMark(point, observed) : undefined) ?? secondaryObservedCourtMark(point, observed)
    : undefined;
  // Other visual modes still supply the old untimed history.
  const outgoingSamples = !trackedFlight && !reduced && continuousPresentation && observed
    ? Math.min(samples, Math.max(1, Math.ceil(observed.age / 2))) : samples;
  const groundOnset = ballOnsetContrast && continuousPresentation && observed?.kind === 'contact' &&
    observed.age >= 0 && observed.age <= 3 && returning && !returning.offGlass &&
    (returning.action === 'forehand' || returning.action === 'backhand');
  return {
    ...frame,
    clearBall: true,
    ...(settledMarks && trackedFlight && frame.source === 'live-practice' && frame.isHoldingPoint
      ? { settledCourtMark: settledCourtMark(point) } : {}),
    depthSortedFlight: trackedFlight && !path,
    coveringPartnerId: trackedFlight && wave1Readability && frame.source === 'live-practice' &&
      !frame.isHoldingPoint && frame.ball.visible && point.athletes
      ? observedPairCover(point.tick, point.events, point.athletes) : undefined,
    ...(wave1Readability ? { wave1Readability, observedCourtMark: observed?.kind === 'contact' ? {
      ...observed,
      ...(groundOnset ? { groundOnsetContrast: true } : {}),
      ...(softAngle && !groundOnset ? { softAngleContact: true } : {}),
      ...(racketAccent ? { racketAccent } : {}),
    } : observed, ...(secondaryObserved ? { secondaryCourtMark: secondaryObserved } : {}), ...(continuousPresentation ? { continuousPresentation } : {}) } : {}),
    impactBurst: !wave1Readability && !reduced && returning && burst && (accent || burst.progress < 0.6) ? {
      ...burst,
      color: accent ?? '#fff6d6',
      strength: accent ? 0.9 : 0.4,
      progress: accent ? burst.progress : burst.progress / 0.6,
    } : undefined,
    glass: reduced || wave1Readability ? undefined : frame.glass,
    ball: path ? frame.ball : {
      ...frame.ball,
      trailColor: reduced ? '#fff3a6' : flightColor,
      // Motion history is newest-first. Leave prediction and aim preview unchanged.
      trail: frame.ball.trail.slice(0, outgoingSamples),
    },
  };
}


export function observedCourtMark(point: Pick<PracticePoint, 'tick' | 'events'>, liveTape = false): MatchRenderFrame['observedCourtMark'] {
  for (let i = point.events.length - 1; i >= 0; i--) {
    const e = point.events[i]!;
    const age = point.tick - e.tick;
    if (age < 0 || age >= 14 || e.kind === 'point' || e.kind === 'whiff') return;
    if (e.kind === 'stroke') return { kind: 'contact', x: e.x, y: e.y, z: e.z, age };
    if (e.kind === 'surface') {
      // Terminal net contacts/faults are superseded by the point event; a
      // live tape touch happens at the existing physical top boundary.
      if (liveTape && e.surface === 'net') {
        const top = netTopHeightAtX(e.x);
        if (e.y >= top && e.y <= top + COURT_WORLD.BALL_RADIUS + 0.000001)
          return { kind: 'net', x: e.x, y: top, z: e.z, age };
      }
      if (e.surface === 'floor') return { kind: 'bounce', x: e.x, y: 0, z: e.z, age };
      if (e.surface === 'glass') return { kind: 'glass', x: e.x, y: e.y, z: e.z, age,
        sidePlane: e.wall === 'side_left' || e.wall === 'side_right' };
      return;
    }
  }
}

/** Preserve an immediately preceding glass rebound or racket contact when both
 * occur in close succession (<= 12 ticks) so off-glass returns stay readable. */
export function secondaryObservedCourtMark(
  point: Pick<PracticePoint, 'tick' | 'events'>,
  primary: NonNullable<MatchRenderFrame['observedCourtMark']>,
): MatchRenderFrame['observedCourtMark'] {
  if (primary.kind !== 'contact' && primary.kind !== 'glass') return;
  const want = primary.kind === 'contact' ? 'glass' : 'contact';
  const primaryTick = point.tick - primary.age;
  for (let i = point.events.length - 1; i >= 0; i--) {
    const e = point.events[i]!;
    if (e.tick >= primaryTick) continue;
    const gap = primaryTick - e.tick;
    const age = point.tick - e.tick;
    if (gap > 12 || age >= 16 || e.kind === 'point' || e.kind === 'whiff' ||
        (e.kind === 'surface' && (e.surface === 'net' || e.surface === 'mesh'))) return;
    if (want === 'contact' && e.kind === 'stroke') {
      return { kind: 'contact', x: e.x, y: e.y, z: e.z, age };
    }
    if (want === 'glass' && e.kind === 'surface' && e.surface === 'glass') {
      return {
        kind: 'glass', x: e.x, y: e.y, z: e.z, age,
        sidePlane: e.wall === 'side_left' || e.wall === 'side_right',
      };
    }
  }
}


/** One legal floor-then-glass leg can contain both collisions in a single
 * simulation tick. The recorded event order (not just its tick) distinguishes
 * a playable rebound from a direct wall. Retain the actual floor glyph for the
 * short existing secondary window; never reach across another ball contact. */
function precedingFloorMark(
  point: Pick<PracticePoint, 'tick' | 'events'>,
  primary: NonNullable<MatchRenderFrame['observedCourtMark']>,
): MatchRenderFrame['observedCourtMark'] {
  const primaryTick = point.tick - primary.age;
  let glass: Extract<PracticeEvent, {kind:'surface'}> | undefined;
  for (let i = point.events.length - 1; i >= 0; i--) {
    const e = point.events[i]!;
    if (e.kind === 'authority' || e.kind === 'coverage') continue;
    if (!glass) {
      if (e.kind !== 'surface' || e.surface !== 'glass' || e.tick !== primaryTick) return;
      glass = e;
      continue;
    }
    const gap = primaryTick - e.tick;
    const age = point.tick - e.tick;
    if (gap < 0 || gap > 12 || age >= 16) return;
    if (e.kind === 'surface' && e.surface === 'floor' && e.team === glass.team)
      return { kind:'bounce', x:e.x, y:0, z:e.z, age };
    return;
  }
}
