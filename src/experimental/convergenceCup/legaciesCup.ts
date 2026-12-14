import { applyRpg } from '../../lib/legacies/progression';
import { sportingSetupFromCareer } from '../livePractice/sportingSetup';
import { CANDIDATE_SLOT, decodeCandidate, candidateIdentity, type CandidateSave } from '../liveSettlement/candidateSave';
import { canPlayChampion, enablePostTitleResearch } from '../w19/deltaEngine';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { BO3_VERSION, BO3_RPG_VERSION, reopenBo3, type Bo3Checkpoint, type Bo3Terminal } from '../liveSettlement/bo3Proof';
import type { CareerAuthority, CareerRow } from '../liveSettlement/authority';
import { LiveMatchRecorder, type LiveMatchRecord, type RecorderCheckpoint } from '../liveSettlement/record';
import { extendCheckpoint } from '../liveSettlement/isolation';
import { canonicalJson } from '../liveSettlement/digest';

export const CLOSURE_CUP_DB = 'padel_closure_cup_v1';
export const CUP_DB = 'padel_convergence_cup_v1';
type Round = 'glass' | 'overhead';
type Entry = { source: CareerRow; season: number; round: Round; cp: Bo3Checkpoint; titles: number; last?: Bo3Terminal };
const same = (a: unknown, b: unknown) => canonicalJson(a) === canonicalJson(b);

export function eligibleForCup(save: CandidateSave, closure = false): boolean {
  const { delta } = save;
  return delta.cleared === FRONTIERS.length && (closure ? Boolean(save.rpg && delta.world?.functional) : canPlayChampion(delta)) && !delta.draft && !save.interrupted && !delta.tour?.active;
}

/** Persist an exact read-only source snapshot per athlete. Never write career currency. */
export async function cupAuthority(db: CareerAuthority, sourceDb: CareerAuthority, closure = false) {
  const current = await sourceDb.read(CANDIDATE_SLOT);
  const qualified = current && decodeCandidate(current.payload);
  if (!current || !qualified || !eligibleForCup(qualified, closure)) throw Error('qualification');
  const id = candidateIdentity(qualified.delta);
  const careerId = 'convergence:' + id;
  const existing = await db.read(careerId);
  const source: CareerRow = existing ? (JSON.parse(existing.payload) as Entry).source : current;
  const frozen = decodeCandidate(source.payload);
  if (!frozen || !eligibleForCup(frozen, closure) || candidateIdentity(frozen.delta) !== id || source.rev > current.rev) throw Error('source');
  async function stillEligible() {
    const latest = await sourceDb.read(CANDIDATE_SLOT);
    const career = latest && decodeCandidate(latest.payload);
    if (!career || candidateIdentity(career.delta) !== id || !eligibleForCup(career, closure)) throw Error('qualification');
  }
  const state = closure ? enablePostTitleResearch(frozen.delta) : frozen.delta;
  const frozenRpg = frozen.rpg;
  if (closure && !frozen.rpg) throw Error('qualification');
  const version = closure ? BO3_RPG_VERSION : BO3_VERSION;
  function fixture(season: number, round: Round) {
    const setup = sportingSetupFromCareer(state, 'balanced', { arenaEvent: round });
    if (!setup?.champion) throw Error('qualification');
    const prep = closure ? applyRpg(setup, frozenRpg!) : setup;
    return { ...prep, seed: setup.seed + (closure ? ':legacy-rpg-v2:' : ':legacy-v1:') + season + ':' + round };
  }
  const start = (season: number, round: Round, titles: number, last?: Bo3Terminal): Entry =>
    ({ source, season, round, titles, last, cp: { version, fixture: fixture(season, round), completed: [] } });
  function decode(row: CareerRow) {
    const entry = JSON.parse(row.payload) as Entry;
    const { season, round, titles, cp, last } = entry;
    if (cp.version !== version || !same(source, entry.source) || row.careerId !== careerId || !Number.isSafeInteger(season) || season < 1 ||
        !Number.isSafeInteger(titles) || titles < 0 || titles >= season ||
        !['glass', 'overhead'].includes(round) || !same(cp.fixture, fixture(season, round))) throw Error('fixture');
    if (last) {
      const priorSeason = round === 'glass' ? season - 1 : season;
      const priorRound = same(last.fixture, fixture(priorSeason, 'glass')) ? 'glass' : 'overhead';
      const prior = reopenBo3({ version, fixture: fixture(priorSeason, priorRound), completed: last.completed });
      if (!prior || prior instanceof LiveMatchRecorder || priorSeason < 1 || !same(prior, last) ||
          (priorRound === 'glass' && prior.winner === 'near') !== (round === 'overhead')) throw Error('bracket');
    } else if (round !== 'glass' || season !== 1) throw Error('missing receipt');
    const opened = reopenBo3(cp);
    if (!opened || (opened instanceof LiveMatchRecorder && opened.finished)) throw Error('replay');
    return { row, entry, opened };
  }
  type View = ReturnType<typeof decode>;
  // Cursor never aliases the UI recorder. Bind it to the exact committed bytes;
  // evict before extending, so a failed replay or transaction cannot poison retries.
  let cursor: { row: CareerRow; replay: LiveMatchRecorder } | undefined;
  async function append(view: View, checkpoint: RecorderCheckpoint, record?: LiveMatchRecord) {
    const { entry, row, opened } = view;
    const { cp } = entry;
    const before = cp.active?.attempts ?? [];
    if (!(opened instanceof LiveMatchRecorder) || checkpoint.attempts.length <= before.length ||
        !same(before, checkpoint.attempts.slice(0, before.length)) ||
        (record && !same(checkpoint, { attempts: record.attempts, slot: record.slot, setupDigest: record.setupDigest }))) throw Error('prefix');
    const next = record ? { ...cp, completed: [...cp.completed, record], active: undefined } : { ...cp, active: checkpoint };
    const payload = JSON.stringify({ ...entry, cp: next });
    const written = { ...row, payload, rev: row.rev + 1 };

    const anchor = opened.checkpoint();
    if (checkpoint.slot !== anchor.slot || checkpoint.setupDigest !== anchor.setupDigest) throw Error('binding');
    let verified: LiveMatchRecorder | undefined;
    if (!record) {
      const cached = cursor;
      cursor = undefined;
      const checker = cached && cached.row.rev === row.rev && cached.row.payload === row.payload
        ? cached.replay : new LiveMatchRecorder(opened.setup, opened.scale);
      const restored = extendCheckpoint(checkpoint, checker);
      if (!restored || !same(restored.checkpoint(), checkpoint)) throw Error('active replay');
      verified = restored;
    }
    const proposed = record ? decode(written) : { row: written, entry: { ...entry, cp: next }, opened };
    const result = await db.commit(careerId, row.rev, payload);
    if (!result.ok) throw Error('stale');
    cursor = verified ? { row: written, replay: verified } : undefined;
    return proposed;
  }
  async function settle(view: View) {
    await stillEligible();
    const { entry: { season, round, titles }, opened } = decode(view.row);
    if (opened instanceof LiveMatchRecorder) throw Error('unfinished');
    const won = opened.winner === 'near';
    const next = won && round === 'glass' ? start(season, 'overhead', titles, opened)
      : start(season + 1, 'glass', titles + Number(won), opened);
    return db.settle({ careerId, slot: [careerId, season, round].join(':'), matchId: opened.matchId,
      outcomeDigest: opened.matchId, owner: CUP_DB, at: Date.now(), accepts: raw => raw === view.row.payload,
      mutate: () => ({ payload: JSON.stringify(next) }) });
  }
  return { open: async () => decode(await db.adopt(careerId, JSON.stringify(start(1, 'glass', 0)))), append, settle,
    equipment: state.archive!.equipped };
}
