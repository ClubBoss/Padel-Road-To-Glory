import { computeChecksum } from '../../adapters/storage/saveStorage';
import { deserializeDelta, deserializeDeltaWithExternalResult, serializeDelta } from '../w19/deltaStorage';
import type { DeltaState } from '../w19/deltaEngine';
import { preparedLiveSetup, settleWithLiveOutcome } from './deltaAdapter';
import { setupDigestOf, verifyLiveRecord, type LiveMatchRecord, type LiveOutcome, type RecorderCheckpoint } from './record';
import { digestOf } from './digest';
import { physicalExecutionOf, PHYSICAL_SCALES } from '../livePractice/sportingSetup';

export const CANDIDATE_DB = 'padel_wave2_disposable_v1';
export const CANDIDATE_SLOT = 'active-disposable-career';

interface Receipt {
  identity: string;
  seq: number;
  matchId: string;
  setupDigest: string;
  kernelVersion: string;
  outcomeDigest: string;
  preparationDigest: string;
  reservation: number;
  cashCents: number;
  xp: number;
  /** Execution version of the live kernel (physical records only; absent on historical receipts so their digests stay valid). */
  execution?: string;
}
type SavedResult =
  | { source: 'canonical' }
  | { source: 'live'; record: LiveMatchRecord; preparation: string; receipt: Receipt };

export interface CandidateSave {
  schema: 'padel.disposable-career';
  version: 1;
  identity: string;
  delta: DeltaState;
  result: SavedResult | null;
  reservation: number | null;
  interrupted: { checkpoint: RecorderCheckpoint; finished?: LiveMatchRecord } | null;
}

export const candidateIdentity = (delta: DeltaState) => String(delta.athlete.createdAtMs);
export function wrapCandidate(delta: DeltaState, reservation: number | null = null): CandidateSave {
  return {
    schema: 'padel.disposable-career', version: 1, identity: candidateIdentity(delta), delta,
    result: delta.last ? { source: 'canonical' } : null, reservation, interrupted: null,
  };
}

export function encodeCandidate(save: CandidateSave): string {
  const payload = JSON.stringify({ ...save, delta: serializeDelta(save.delta) });
  return JSON.stringify({ payload, checksum: computeChecksum(payload) });
}

function makeReceipt(before: DeltaState, after: DeltaState, record: LiveMatchRecord, preparation: string, reservation: number): Receipt {
  const execution = physicalExecutionOf(record.scale);
  return {
    identity: candidateIdentity(before), seq: after.matchSeq, matchId: record.matchId, setupDigest: record.setupDigest,
    kernelVersion: record.kernelVersion, outcomeDigest: record.outcomeDigest, preparationDigest: digestOf(preparation),
    reservation, cashCents: after.athlete.economy.cashCents - before.athlete.economy.cashCents, xp: after.xp - before.xp,
    ...(execution ? { execution } : {}),
  };
}

export function applyCandidateLive(save: CandidateSave, record: LiveMatchRecord, outcome: LiveOutcome): CandidateSave | null {
  const next = settleWithLiveOutcome(save.delta, record, outcome);
  if (!next || save.reservation === null) return null;
  const preparation = serializeDelta({ ...save.delta, last: null });
  return { ...save, delta: next, reservation: null, interrupted: null,
    result: { source: 'live', record, preparation, receipt: makeReceipt(save.delta, next, record, preparation, save.reservation) } };
}

function validLiveResult(result: Extract<SavedResult, { source: 'live' }>, delta: DeltaState, identity: string): boolean {
  if (typeof result.preparation !== 'string') return false;
  // Preparation is a frozen draft snapshot. Its previous result is deliberately outside this snapshot.
  const before = deserializeDeltaWithExternalResult(result.preparation, prepared => Boolean(preparedLiveSetup(prepared)));
  if (!before || candidateIdentity(before) !== identity) return false;
  const replay = verifyLiveRecord(result.record);
  const next = replay.ok && settleWithLiveOutcome(before, result.record, replay.outcome);
  return Boolean(next && Number.isSafeInteger(result.receipt?.reservation) && result.receipt.reservation >= 1 &&
    digestOf(makeReceipt(before, next, result.record, result.preparation, result.receipt.reservation)) === digestOf(result.receipt) &&
    delta.matchSeq === next.matchSeq && delta.wins === next.wins && delta.localWins === next.localWins &&
    delta.cleared === next.cleared && delta.titles === next.titles && delta.archive?.eligibility === next.archive?.eligibility &&
    // The journal can advance between matches without changing the settled sporting world.
    (delta.world?.functional?.storyRead ?? 0) >= (next.world?.functional?.storyRead ?? 0) &&
    digestOf(delta.world && { ...delta.world, functional: next.world?.functional }) === digestOf(next.world) &&
    digestOf(delta.athlete.partnerChemistry) === digestOf(next.athlete.partnerChemistry));
}

/** Validate the legacy career envelope independently of the source-specific latest result. */
export function decodeCandidate(raw: string): CandidateSave | null {
  try {
    const { payload, checksum } = JSON.parse(raw);
    if (typeof payload !== 'string' || computeChecksum(payload) !== checksum) return null;
    const parsed = JSON.parse(payload);
    if (parsed.schema !== 'padel.disposable-career' || parsed.version !== 1 || typeof parsed.delta !== 'string') return null;
    const result: SavedResult | null = parsed.result;
    const delta = result?.source === 'live'
      ? deserializeDeltaWithExternalResult(parsed.delta, state => validLiveResult(result, state, parsed.identity))
      : deserializeDelta(parsed.delta);
    if (!delta || !delta.development || delta.archive?.mode !== 'sport-stable' || parsed.identity !== candidateIdentity(delta)) return null;
    const save: CandidateSave = { ...parsed, delta };
    if (delta.draft ? !Number.isSafeInteger(save.reservation) || (save.reservation ?? 0) < 1 : save.reservation !== null) return null;
    if (result === null) {
      if (delta.matchSeq !== 0 || delta.last !== null) return null;
    } else if (result.source === 'canonical') {
      if (!delta.last) return null;
    } else if (result.source !== 'live') return null;

    // A checkpoint is recoverable data. A bad checkpoint must never hide a valid career.
    if (save.interrupted) {
      const { checkpoint, finished } = save.interrupted;
      const setup = preparedLiveSetup(delta);
      const matches = setup && checkpoint?.slot === setup.seed && [...PHYSICAL_SCALES, 'pair-relative' as const].some(scale => checkpoint.setupDigest === setupDigestOf(setup, scale)) &&
        Array.isArray(checkpoint.attempts);
      if (!matches || (finished && (finished.slot !== checkpoint.slot || finished.setupDigest !== checkpoint.setupDigest ||
          digestOf(finished.attempts) !== digestOf(checkpoint.attempts)))) save.interrupted = null;
    }
    return save;
  } catch { return null; }
}
