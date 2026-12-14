import type { MatchRenderFrame } from '../integratedMatch/PadelMatchRenderer';
import type { BallGuide } from './practiceFrame';
import type { PracticeEvent, PracticePoint } from './simulation';
import { baselineTone } from './sportingFeedback';

// Opt-in, disposable Playtest. No effect on the input stream or sporting record.
export function courtFeelEnabled(playtest: boolean | undefined, query: URLSearchParams) {
  return Boolean(playtest && query.get('finish') === '1' && query.get('beta') === '1');
}

export function courtTone(event: PracticeEvent, attempt?: number) {
  // PracticePoint ends on either fault; LiveSet awards only on the second.
  if (event.kind === 'point' && event.reason === 'service_fault' && attempt === 1) return;
  if (event.kind === 'stroke' && event.action !== 'lob') return event.speed > 24 ? 'smash' : 'racket';
  return baselineTone(event);
}

/** A quiet serve, brief routine contacts and a selective accent. Only observed
 * outgoing flights get colour; never tint a forecast or infer a point winner. */
export function courtFeel(frame: MatchRenderFrame, point: Pick<PracticePoint, 'tick' | 'events'>,
  guide: BallGuide, reduced: boolean): MatchRenderFrame {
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
  const accent = attack ? '#ff9957' : recovery ? '#80eaff' : undefined;
  const burst = frame.impactBurst;
  const path = guide === 'path';
  const samples = reduced ? 4 : accent ? 11 : 7;
  return {
    ...frame,
    clearBall: true,
    impactBurst: !reduced && returning && burst && (accent || burst.progress < 0.6) ? {
      ...burst,
      color: accent ?? '#fff6d6',
      strength: accent ? 0.9 : 0.4,
      progress: accent ? burst.progress : burst.progress / 0.6,
    } : undefined,
    glass: reduced ? undefined : frame.glass,
    ball: path ? frame.ball : {
      ...frame.ball,
      trailColor: (!reduced && accent) || '#fff3a6',
      // Motion history is newest-first. Leave prediction and aim preview unchanged.
      trail: frame.ball.trail.slice(0, samples),
    },
  };
}
