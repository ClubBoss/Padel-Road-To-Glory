import type { PrimaryAxisId } from '../../core/types';
import type { LiveMatchRecord } from '../liveSettlement/record';
import type { LivePoint } from '../livePractice/liveObjectives';
import type { NetTime } from './netTime';
import { summarizeLostPoints, type LostPointReadout } from '../livePractice/liveMatchReadout';

export type WeaknessKind = 'glass' | 'late' | 'errors' | 'predictable' | 'net_ceded' | 'unreturned';

export interface MatchDiagnosis {
  readonly kind: WeaknessKind;
  readonly fact: string;
  readonly cue: string;
  readonly action: { readonly kind: 'drill'; readonly axis: PrimaryAxisId } | { readonly kind: 'practice' };
}

/** Do not prescribe an unrelated drill below the measured weakness. If its
 * own drill is unavailable, offer the existing no-reward practice when legal. */
export function diagnosisAction(diagnosis: MatchDiagnosis | undefined, canTrain: boolean, canPractice: boolean): MatchDiagnosis['action'] | undefined {
  const action = diagnosis?.action;
  if (!action) return undefined;
  if (action.kind === 'drill' && canTrain) return action;
  return canPractice ? { kind: 'practice' } : undefined;
}

/** Same threshold as `readSetForm` in model.ts so diagnostics match kernel telemetry exactly. */
const FULL_STRETCH = 0.7;

/**
 * Pure, read-only diagnosis of an athlete's actual recorded points in a Live set.
 * Returns at most one concrete padel weakness grounded strictly in recorded events.
 */
export function diagnoseLiveSet(points: readonly (LivePoint & { readonly net?: NetTime })[]): MatchDiagnosis | undefined {
  let strokes = 0;
  let stretched = 0;
  let errors = 0;
  let netErrors = 0;
  let winners = 0;
  let glassLosses = 0;
  let unreturned = 0;
  let lobs = 0;
  let volleys = 0;
  let ourNet = 0;
  let ourAll = 0;
  let theirNet = 0;
  let theirAll = 0;

  for (const point of points) {
    if (point.net) {
      ourNet += point.net.ours[0];
      ourAll += point.net.ours[1];
      theirNet += point.net.theirs[0];
      theirAll += point.net.theirs[1];
    }
    let lastStroke: Extract<LivePoint['events'][number], { kind: 'stroke' }> | undefined;
    for (const e of point.events) {
      if (e.kind === 'stroke') {
        lastStroke = e;
        if (e.actor === 'alex' && e.incoming > 0) {
          strokes++;
          if (e.stretch >= FULL_STRETCH) stretched++;
          if (e.action === 'lob') lobs++;
          if (e.action === 'volley_fh' || e.action === 'volley_bh') volleys++;
        }
      } else if (e.kind === 'point') {
        // A second-bounce winner after an uninterrupted opponent stroke is a
        // pair-level missed return, never evidence of one player's mistake.
        if (point.result.winner === 'far' && point.result.reason === 'second_bounce'
          && e.winner === 'far' && e.reason === 'second_bounce'
          && e.terminal?.kind === 'winner' && e.terminal.team === 'far'
          && (lastStroke?.actor === 'mia' || lastStroke?.actor === 'leo')
          && lastStroke.actor === e.terminal.actor) {
          unreturned++;
        }
        if (e.terminal?.actor !== 'alex' || point.result.reason === 'service_fault') continue;
        if (point.result.winner === 'near') {
          winners++;
        } else if (lastStroke?.actor === 'alex' && lastStroke.incoming > 0) {
          errors++;
          if (point.result.reason === 'net') netErrors++;
          if (lastStroke.offGlass) glassLosses++;
        }
      }
    }
  }

  if (glassLosses >= 2) {
    return {
      kind: 'glass',
      fact: `Lost ${glassLosses} points off the glass`,
      cue: 'Let deep rebounds pass before swinging, or warm up returns in Practice.',
      action: { kind: 'practice' },
    };
  }

  if (strokes >= 6 && stretched / strokes >= 0.35) {
    const pct = Math.round((stretched / strokes) * 100);
    return {
      kind: 'late',
      fact: `Stretched on ${pct}% of your returns`,
      cue: 'A stretched reach shrinks your margin — Agility training helps court recovery.',
      action: { kind: 'drill', axis: 'agility' },
    };
  }

  if (netErrors >= 2 && errors > winners) {
    return {
      kind: 'errors',
      fact: `${netErrors} net errors vs ${winners} winner${winners === 1 ? '' : 's'}`,
      cue: 'Give your groundstrokes more height over the tape — Control tightens scatter.',
      action: { kind: 'drill', axis: 'control' },
    };
  }

  if (ourAll > 0 && theirAll > 0) {
    const oursPct = Math.round((ourNet / ourAll) * 100);
    const theirsPct = Math.round((theirNet / theirAll) * 100);
    if (theirsPct >= 58 && oursPct <= 35) {
      return {
        kind: 'net_ceded',
        fact: `Opponents held the net ${theirsPct}% of the set`,
        cue: 'Use deep lobs to push them back, or rehearse timing in Practice.',
        action: { kind: 'practice' },
      };
    }
  }

  if (strokes >= 10 && lobs === 0 && volleys === 0 && winners <= 1) {
    return {
      kind: 'predictable',
      fact: 'You played no lobs or volleys on returns',
      cue: 'Mixing height and net pressure breaks opponent rhythm — try a quick Practice rally.',
      action: { kind: 'practice' },
    };
  }

  // Keep more specific, measured weaknesses ahead of this novice fallback.
  if (unreturned >= 2) {
    return {
      kind: 'unreturned',
      fact: `Your pair conceded ${unreturned} points on the second bounce`,
      cue: 'Move early to meet the next ball before its second bounce.',
      action: { kind: 'practice' },
    };
  }

  return undefined;
}

// Settlement verifies a record before encoding it. Result receives a decoded
// copy, so object identity is not stable across that boundary. Keep the one
// latest verified match's diagnosis in memory; never persist new save data.
const recordIdentity = (record: LiveMatchRecord) =>
  [record.matchId, record.setupDigest, record.outcomeDigest, record.slot, record.kernelVersion].join(':');
type VerifiedLossFacts = Readonly<{ readout:LostPointReadout; last?:LivePoint }>;
let latest: { readonly key: string; readonly diagnosis?: MatchDiagnosis; readonly loss:VerifiedLossFacts } | undefined;

/** Store in-session diagnosis for a verified live record without touching save schema. */
export const rememberDiagnosis = (record: LiveMatchRecord, points: readonly (LivePoint & { readonly net?: NetTime })[]): void => {
  latest = { key: recordIdentity(record), diagnosis: diagnoseLiveSet(points), loss:{readout:summarizeLostPoints(points),last:points.at(-1)} };
};

export const diagnosisOf = (record: LiveMatchRecord | undefined): MatchDiagnosis | undefined =>
  record && latest?.key === recordIdentity(record) ? latest.diagnosis : undefined;

/** Only the already verified in-session observations for this exact match. A
 * restored older receipt deliberately does not trigger another simulation. */
export const verifiedLossFactsOf = (record:LiveMatchRecord|undefined):VerifiedLossFacts|undefined =>
  record && latest?.key===recordIdentity(record) ? latest.loss : undefined;
