import { computeChecksum } from '../../adapters/storage/saveStorage';
import { archiveTier, buyArchiveCase, equipArchiveModel } from '../bplus/archive';
import { createArchiveCareer } from '../v10g/sportFirst';
import { startHomeProgram } from '../v10c/development';
import { advanceDelta, DELTA_PLANS, lockDeltaTactic, prepareDeltaMatch, settleDeltaMatch, startDeltaTour, cancelDeltaTour, type DeltaState, type DeltaTourFormat } from '../w19/deltaEngine';
import { deserializeDelta } from '../w19/deltaStorage';
import { applyCandidateLive, CANDIDATE_SLOT, decodeCandidate, encodeCandidate, wrapCandidate } from './candidateSave';
import type { CandidateSave } from './candidateSave';
import type { CareerAuthority, CareerRow } from './authority';
import { preparedLiveSetup } from './deltaAdapter';
import { settleLiveAtomic } from './settle';
import { setupDigestOf, type LiveMatchRecord, type RecorderCheckpoint } from './record';
import { careerIdentityOf } from './career';
import { PHYSICAL_SCALES } from '../livePractice/sportingSetup';

export type CandidateAction =
  | { type: 'prepare'; args: Parameters<typeof prepareDeltaMatch> extends [unknown, ...infer Args] ? Args : never }
  | { type: 'canonical' }
  | { type: 'develop'; change: (state: DeltaState) => DeltaState }
  | { type: 'buy' }
  | { type: 'equip'; model: Parameters<typeof equipArchiveModel>[1] }
  | { type: 'train'; axis: Parameters<typeof startHomeProgram>[1] }
  | { type: 'advance'; now: number }
  | { type: 'checkpoint'; checkpoint: RecorderCheckpoint; finished?: LiveMatchRecord }
  | { type: 'startTour'; format: DeltaTourFormat }
  | { type: 'cancelTour' }
  | { type: 'discard' };

export interface CandidateSnapshot { row: CareerRow; save: CandidateSave }
export type CandidateWrite = 'applied' | 'rejected' | 'stale' | 'unavailable';

function nextSave(save: CandidateSave, action: CandidateAction, nextRevision: number): CandidateSave | null {
  const s = save.delta;
  let delta = s;
  switch (action.type) {
    case 'prepare': {
      const prepared = prepareDeltaMatch(s, ...action.args);
      if (prepared === s) return null;
      return { ...save, delta: lockDeltaTactic(prepared, action.args[1]), reservation: nextRevision };
    }
    case 'canonical':
      if (!save.interrupted?.finished && s.draft?.selected && DELTA_PLANS.includes(s.draft.selected)) delta = settleDeltaMatch(s, s.draft.selected);
      break;
    case 'develop':
      if (s.draft) return null;
      delta = action.change(s);
      // Match preparation and settlement always use their explicit authority commands.
      if (delta.draft || delta.matchSeq !== s.matchSeq || delta.last !== s.last) return null;
      break;
    case 'buy':
      delta = buyArchiveCase(s, archiveTier(s.cleared), { kind: 'sport' }, s.archive!.revision);
      break;
    case 'equip':
      delta = equipArchiveModel(s, action.model, s.archive!.revision);
      break;
    case 'train':
      delta = startHomeProgram(s, action.axis);
      break;
    case 'advance':
      if (!s.draft) delta = advanceDelta(s, action.now);
      break;
    case 'checkpoint': {
      const setup = preparedLiveSetup(s);
      if (!setup || action.checkpoint.slot !== setup.seed ||
          ![...PHYSICAL_SCALES, 'pair-relative' as const].some(scale => action.checkpoint.setupDigest === setupDigestOf(setup, scale)) ||
          action.checkpoint.attempts.length < (save.interrupted?.checkpoint.attempts.length ?? 0) ||
          save.interrupted?.finished) return null;
      return { ...save, interrupted: { checkpoint: action.checkpoint, ...(action.finished ? { finished: action.finished } : {}) } };
    }
    case 'startTour':
      delta = startDeltaTour(s, action.format);
      break;
    case 'cancelTour':
      delta = cancelDeltaTour(s);
      break;
    case 'discard':
      return s.draft ? { ...save, delta: { ...s, draft: null }, reservation: null, interrupted: null } : null;
  }
  if (delta === s) return null;
  if (delta.matchSeq !== s.matchSeq) return { ...save, delta, interrupted: null, reservation: null, result: { source: 'canonical' } };
  return { ...save, delta };
}

/** Every browser writer of the disposable career passes through the same IndexedDB row/revision. */
export class CandidateCareer {
  constructor(private readonly authority: CareerAuthority) {}

  async open(now = Date.now()): Promise<CandidateSnapshot> {
    const row = await this.authority.read(CANDIDATE_SLOT) ??
      await this.authority.adopt(CANDIDATE_SLOT, encodeCandidate(wrapCandidate(createArchiveCareer(now, 'sport-stable'))));
    const save = decodeCandidate(row.payload);
    if (!save) throw new Error('disposable career could not be verified');
    return { row, save };
  }

  async write(snapshot: CandidateSnapshot, action: CandidateAction): Promise<CandidateWrite> {
    return (await this.writeSnapshot(snapshot, action)).status;
  }

  async writeSnapshot(snapshot: CandidateSnapshot, action: CandidateAction, now?: number):
    Promise<{ status: 'applied'; snapshot: CandidateSnapshot } | { status: Exclude<CandidateWrite, 'applied'> }> {
    const before = snapshot.save;
    const delta = now === undefined ? before.delta : advanceDelta(before.delta, now);
    const progressed = delta === before.delta ? before : { ...before, delta };
    const save = nextSave(progressed, action, snapshot.row.rev + 1);
    if (!save) return { status: 'rejected' };
    try {
      const payload = encodeCandidate(save);
      const result = await this.authority.commit(CANDIDATE_SLOT, snapshot.row.rev, payload);
      return result.ok ? {
        status: 'applied', snapshot: { save, row: { ...snapshot.row, rev: result.rev, payload } },
      } : { status: 'stale' };
    } catch { return { status: 'unavailable' }; }
  }

  /** Fixture compatibility is callable only against the explicitly supplied disposable authority. */
  importCanonical(raw: string, expectedRev: number): Promise<CandidateWrite> {
    const delta = deserializeDelta(raw);
    if (!delta || delta.archive?.mode !== 'sport-stable' || (delta.matchSeq > 0 && !delta.last)) return Promise.resolve('rejected');
    const payload = encodeCandidate(wrapCandidate(delta, delta.draft ? expectedRev + 1 : null));
    return this.commit(expectedRev, payload);
  }

  async reset(expectedRev: number, now = Date.now()): Promise<CandidateWrite> {
    const current = await this.authority.read(CANDIDATE_SLOT).catch(() => undefined);
    if (!current) return 'unavailable';
    if (current.rev !== expectedRev) return 'stale';
    const oldIdentity = Number(decodeCandidate(current.payload)?.identity) || 0;
    return this.commit(expectedRev, encodeCandidate(wrapCandidate(createArchiveCareer(Math.max(now, oldIdentity + 1), 'sport-stable'))));
  }

  async recoverCorrupt(now = Date.now()): Promise<CandidateWrite> {
    const row = await this.authority.read(CANDIDATE_SLOT).catch(() => undefined);
    if (!row) return 'unavailable';
    if (decodeCandidate(row.payload)) return 'rejected';
    return this.commit(row.rev, encodeCandidate(wrapCandidate(createArchiveCareer(now, 'sport-stable'))));
  }

  settle(record: LiveMatchRecord, reservation: number, now?: number) {
    return settleLiveAtomic(record, this.authority, {
      careerId: CANDIDATE_SLOT,
      accepts: raw => {
        const envelope = JSON.parse(raw);
        if (typeof envelope.payload !== 'string' || computeChecksum(envelope.payload) !== envelope.checksum) throw new Error('invalid career envelope');
        const payload = JSON.parse(envelope.payload);
        if (payload?.identity !== careerIdentityOf(record.slot)) return false;
        const result = payload.result;
        return payload.reservation === reservation || (result?.source === 'live' &&
          result.receipt?.reservation === reservation && result.receipt?.matchId === record.matchId);
      },
      mutate: (verifiedRecord, outcome) => raw => {
        const save = decodeCandidate(raw);
        if (!save) throw new Error('invalid disposable career');
        if (save.result?.source === 'live' && save.result.receipt.matchId === verifiedRecord.matchId) return { reject: 'already' };
        const progressed = now === undefined ? save : { ...save, delta: advanceDelta(save.delta, now) };
        const next = applyCandidateLive(progressed, verifiedRecord, outcome);
        if (!next) return { reject: 'superseded' };
        return { payload: encodeCandidate(next) };
      },
    });
  }

  private async commit(rev: number, payload: string): Promise<CandidateWrite> {
    try {
      const result = await this.authority.commit(CANDIDATE_SLOT, rev, payload);
      return result.ok ? 'applied' : 'stale';
    } catch { return 'unavailable'; }
  }
}
