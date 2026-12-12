import { describe, expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { canPlayChampion, lockDeltaTactic, prepareDeltaMatch, settleDeltaMatch, type DeltaState } from '../w19/deltaEngine';
import { deserializeDelta, serializeDelta } from '../w19/deltaStorage';
import { careerVariant } from '../v8c/variant';
import type { MatchPlan } from '../../core/match/rallyTrace';
import type { PracticeMatch } from '../../core/match/practiceMatch';
import { sportingSetupFromCareer, type SportingSetup } from '../livePractice/sportingSetup';
import type { Aim, Direction, PracticePoint } from '../livePractice/simulation';
import { MemoryAuthority, authorityMirrorKey, syncMirror } from './authority';
import { careerIdentityOf, type ApplyResult, type CareerSave, type CareerStore } from './career';
import { MemoryClaims, type LockProvider } from './claims';
import { playLiveSet } from './driver';
import { KEYS, clearCheckpoint, readQuarantine, quarantine, resumeRecorder, saveCheckpoint, type KV } from './isolation';
import { LiveMatchRecorder, rewardInput, setupDigestOf, verifyLiveRecord, type LiveMatchRecord, type LiveOutcome } from './record';
import { REWARDS_ENABLED, reconcile, settleLiveMatch, type SettleStatus } from './settle';

/**
 * Executable career -> live -> verified outcome -> settlement -> progression proof (Wave I, P0 convergence).
 *
 * Everything here runs on DISPOSABLE synthetic B+ careers built with the real constructor the player route uses
 * (`createArchiveCareer(now, 'sport-stable')`, see DeltaView `initial`). Nothing reads or writes `localStorage`; the real
 * save key is only seeded into an in-memory KV to prove it stays byte-identical.
 *
 * Reused unchanged: B+ preparation (`prepareDeltaMatch`/`lockDeltaTactic`), today's reward calculation (`settleDeltaMatch`),
 * the read-only sporting projection (`sportingSetupFromCareer`), the PR79 kernel through the PR82 recorder
 * (`LiveMatchRecorder`, `playLiveSet`), replay verification (`verifyLiveRecord`), the reward boundary (`rewardInput`),
 * claims/settlement/reconciliation (`settleLiveMatch`, `reconcile`), the shared authority (`MemoryAuthority.settle`,
 * `resetCareer`, `syncMirror`) and interrupted-match isolation (`saveCheckpoint`, `resumeRecorder`, `quarantine`).
 *
 * Test-only (the proposed adapter, NOT production code): `settleWithLiveOutcome` feeds a verified live outcome into the
 * existing reward calculation, and `decideLive` is the career-application guard (identity, receipt, slot, setup digest).
 * Persistent live rewards remain HOLD: production `REWARDS_ENABLED` stays false and no production module changes.
 */

const NOW = 1796800400000;
const REAL_SAVE_KEY = careerVariant('?sportfirst=bplus-sport-hybrid-art').key;
const noLock: LockProvider = { kind: 'none', run: (_n, fn) => fn() };
const HEAVY = 120_000;
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

// ---------------------------------------------------------------- synthetic career and preparation (B+ contracts)

/** Disposable B+ career: the same constructor the default player route uses for a new career. */
const freshCareer = (): DeltaState => createArchiveCareer(NOW, 'sport-stable');
/** Today's rewarded Auto path, exactly as DeltaView runs it: prepare -> lock tactic -> settle the selected continuation. */
const todayAuto = (s: DeltaState, plan: MatchPlan = 'balanced'): DeltaState =>
  settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(s, canPlayChampion(s), plan), plan), plan);
/** Career match preparation: persists the frozen draft that reserves slot `matchSeq + 1` (DeltaView.play). */
const prepare = (s: DeltaState, plan: MatchPlan = 'balanced'): DeltaState => prepareDeltaMatch(s, canPlayChampion(s), plan);
/** A career that has qualified for its frontier champion through two real rewarded Auto wins. */
function championCareer(): DeltaState {
  let s = freshCareer();
  for (let i = 0; i < 8 && !canPlayChampion(s); i += 1) s = todayAuto(s);
  if (!canPlayChampion(s)) throw new Error('synthetic career did not qualify');
  return s;
}

// ---------------------------------------------------------------- live play through the real kernel (headless)

type Policy = (point: PracticePoint, tick: number) => readonly [Direction | null, Aim | null];
/** Auto: the kernel plays the hero (no input at all), as when the player never touches the joystick. */
const AUTO: Policy = () => [null, null];
/** Assisted Control: deterministic movement nudges toward the ball and/or held aim pulses; strokes stay automatic. */
const assisted = (variant: 0 | 1 | 2 | 3): Policy => (p, t) => {
  const phase = t % 240;
  const nudge = phase < 20 ? { x: p.ball.x > p.athletes[0]!.x ? 0.6 : -0.6, z: 0 } : null;
  if (variant === 0) return [nudge, null];
  if (variant === 1) return [null, phase >= 100 && phase < 160 ? { x: 0.4, y: -0.8 } : null];
  if (variant === 2) return [nudge, phase >= 100 && phase < 160 ? { x: -0.35, y: 0.7 } : null];
  return [null, phase < 120 ? { x: 0.5, y: -0.9 } : null];
};

/** Plays points on a recorder (fresh or resumed) with a policy, optionally stopping after `maxPoints` (interruption). */
function drive(rec: LiveMatchRecorder, policy: Policy, maxPoints = Infinity): LiveMatchRecorder {
  let played = 0;
  while (!rec.finished && played < maxPoints && played < 500) {
    const point = rec.newPoint();
    for (let t = 0; t < 6000 && !point.result; t += 1) { const [move, aim] = policy(point, t); point.step(move, aim); }
    rec.complete(point);
    played += 1;
  }
  return rec;
}

interface Candidate { id: string; mode: 'auto' | 'assisted'; play: (setup: SportingSetup) => LiveMatchRecord }
const CANDIDATES: readonly Candidate[] = [
  { id: 'auto', mode: 'auto', play: setup => drive(new LiveMatchRecorder(setup), AUTO).build() },
  ...([0, 1, 2, 3] as const).map((v): Candidate => ({ id: 'assist-' + v, mode: 'assisted', play: setup => drive(new LiveMatchRecorder(setup), assisted(v)).build() })),
  ...[0, 1, 2, 3, 4, 5].map((salt): Candidate => ({ id: 'wander-' + salt, mode: 'assisted', play: setup => playLiveSet(setup, undefined, 'wander', salt) })),
];
const played = new Map<string, LiveMatchRecord>();
function playAs(setup: SportingSetup, c: Candidate): LiveMatchRecord {
  const key = setupDigestOf(setup, 'pair-relative') + '|' + c.id;
  if (!played.has(key)) played.set(key, c.play(setup));
  return played.get(key)!;
}
/** Deterministic search over the fixed candidate list; outcomes are never hard-coded, so an engine difference cannot fake a case. */
function find(setup: SportingSetup, mode: 'auto' | 'assisted' | 'any', pred: (o: LiveOutcome) => boolean): { candidate: Candidate; record: LiveMatchRecord } | undefined {
  for (const candidate of CANDIDATES) {
    if (mode !== 'any' && candidate.mode !== mode) continue;
    const record = playAs(setup, candidate);
    if (pred(record.outcome)) return { candidate, record };
  }
  return undefined;
}
const usedManual = (r: LiveMatchRecord) => r.attempts.some(a => a.inputs.some(i => i.move));
const usedAim = (r: LiveMatchRecord) => r.attempts.some(a => a.inputs.some(i => i.aim));
const inputCount = (r: LiveMatchRecord) => r.attempts.reduce((n, a) => n + a.inputs.length, 0);
const won = (o: LiveOutcome) => o.winner === 'near';

// ---------------------------------------------------------------- proposed adapter (test-only) over the existing reward calculation

/**
 * The live outcome enters the EXISTING calculation: the selected continuation of the persisted draft is replaced by a
 * match that carries only `rewardInput(outcome)` (winner + final score) and keeps the draft's own seed/plan/engine identity.
 * No legacy rally events are carried over, so nothing the kernel did not produce can influence settlement.
 */
function settleWithLiveOutcome(s: DeltaState, outcome: LiveOutcome): DeltaState {
  const d = s.draft;
  if (!d) return s;
  const tactic = d.selected ?? d.plan;
  const locked = d.selected ? s : lockDeltaTactic(s, tactic);
  const draft = locked.draft!;
  const reward = rewardInput(outcome);
  const live: PracticeMatch = { ...draft.choices[tactic], winner: reward.winner, finalScore: reward.finalScore, events: [] };
  return settleDeltaMatch({ ...locked, draft: { ...draft, choices: { ...draft.choices, [tactic]: live } } }, tactic);
}

/** Disposable career payload: the PR82 `CareerSave` envelope (identity, revision, matchSeq, receipt ledger) around a B+ state. */
type Envelope = CareerSave & { delta: DeltaState };
const envelope = (delta: DeltaState): Envelope => ({ identity: String(delta.athlete.createdAtMs), revision: 0, matchSeq: delta.matchSeq, ledger: [], delta });

/** Career-application guard (same order as PR82 `applyLiveOutcome`), plus the live-specific stale-setup check. */
function decideLive(cur: Envelope | null, record: LiveMatchRecord, outcome: LiveOutcome): { next: Envelope } | { reject: 'already' | 'superseded' | 'orphaned' } {
  const identity = careerIdentityOf(record.slot);
  if (!cur || cur.identity !== identity || String(cur.delta.athlete.createdAtMs) !== identity) return { reject: 'orphaned' };
  if (cur.ledger.some(e => e.matchId === record.matchId)) return { reject: 'already' };
  const s = cur.delta;
  if (s.matchSeq + 1 !== record.setup.seq || s.draft?.seq !== record.setup.seq) return { reject: 'superseded' };
  // The record must have been minted from THIS persisted preparation (plan, rival, axes, partner, kit): otherwise stale.
  const current = sportingSetupFromCareer(s);
  if (!current || setupDigestOf(current, record.scale) !== record.setupDigest) return { reject: 'superseded' };
  const next = settleWithLiveOutcome(s, outcome);
  if (next === s || next.matchSeq !== record.setup.seq) return { reject: 'superseded' };
  return { next: { ...cur, revision: cur.revision + 1, matchSeq: next.matchSeq, ledger: [...cur.ledger, { source: 'live', matchId: record.matchId, seq: next.matchSeq }], delta: next } };
}

/** In-memory career store (never localStorage). Counts writes so "exactly once" is observable. */
class DisposableCareer implements CareerStore {
  save: Envelope | null;
  writes = 0;
  failWrites = false;
  constructor(delta: DeltaState) { this.save = envelope(clone(delta)); }
  read(): Envelope | null { return this.save ? clone(this.save) : null; }
  write(next: CareerSave): void { if (this.failWrites) throw new Error('quota'); this.writes += 1; this.save = clone(next as Envelope); }
  get delta(): DeltaState { return this.save!.delta; }
}
function applyLive(store: DisposableCareer, record: LiveMatchRecord, outcome: LiveOutcome): ApplyResult {
  const d = decideLive(store.read(), record, outcome);
  if ('reject' in d) return d.reject;
  store.write(d.next);
  return store.read()?.ledger.some(e => e.matchId === record.matchId) ? 'applied' : 'retry';
}
/** Today's Auto settlement of the same slot on the same disposable save (the non-live writer). */
function applyTodayAuto(store: DisposableCareer): boolean {
  const cur = store.read()!;
  const d = cur.delta.draft;
  if (!d) return false;
  const tactic = d.selected ?? d.plan;
  const next = settleDeltaMatch(d.selected ? cur.delta : lockDeltaTactic(cur.delta, tactic), tactic);
  if (next.matchSeq !== cur.matchSeq + 1) return false;
  const written: Envelope = { ...cur, revision: cur.revision + 1, matchSeq: next.matchSeq, ledger: [...cur.ledger, { source: 'auto', matchId: 'auto:' + next.matchSeq, seq: next.matchSeq }], delta: next };
  store.write(written);
  return true;
}
const settleLive = (record: LiveMatchRecord, store: DisposableCareer, backend: MemoryClaims, extra: { now?: () => number; owner?: string } = {}): Promise<SettleStatus> =>
  settleLiveMatch(record, { backend, lock: noLock, apply: (r, o) => applyLive(store, r, o), ...extra });

/** What a player gets from a settlement: compared field by field between the live path and today's path. */
function rewardOf(before: DeltaState, after: DeltaState) {
  return {
    matchSeq: after.matchSeq, wins: after.wins, localWins: after.localWins, cleared: after.cleared, titles: after.titles,
    cash: after.athlete.economy.cashCents - before.athlete.economy.cashCents,
    earned: after.athlete.economy.lifetimeEarnedCents - before.athlete.economy.lifetimeEarnedCents,
    xp: after.xp - before.xp, lastCash: after.last?.cashCents, lastXp: after.last?.xp, archiveReward: after.last?.archiveReward,
    winner: after.last?.match.winner, games: [after.last?.match.finalScore.gamesPlayer, after.last?.match.finalScore.gamesOpponent],
    pp: after.archive?.ppHalf, carry: after.archive?.carryHalf, eligibleSets: after.archive?.eligibleSets, cases: after.archive?.cases.length,
    chemistry: after.athlete.partnerChemistry, rivals: after.world?.rivals, draft: after.draft,
  };
}
const asLiveOutcome = (m: PracticeMatch): LiveOutcome => ({ winner: m.winner === 'player_pair' ? 'near' : 'far', finalScore: m.finalScore, scoredPoints: m.events.length });

/** If the test environment provides a global storage, the proof must leave it exactly as found. */
const globalStorage = (globalThis as { localStorage?: Pick<Storage, 'getItem' | 'length'> }).localStorage;
const globalBefore = globalStorage ? { length: globalStorage.length, real: globalStorage.getItem(REAL_SAVE_KEY) } : null;

class MemKV implements KV {
  data = new Map<string, string>();
  getItem(k: string) { return this.data.get(k) ?? null; }
  setItem(k: string, v: string) { this.data.set(k, v); }
  removeItem(k: string) { this.data.delete(k); }
}

// ================================================================================================= proof

describe('career -> live -> verified outcome -> settlement -> progression (synthetic B+ career only)', () => {
  it('(a) prepares a live match from a synthetic B+ career: the setup is the persisted draft, read-only and slot-bound', () => {
    const career = freshCareer();
    const prepared = prepare(career);
    const d = prepared.draft!;
    const setup = sportingSetupFromCareer(prepared)!;
    expect(career.draft).toBeNull();
    expect(prepared.matchSeq).toBe(career.matchSeq);
    expect(d.seq).toBe(career.matchSeq + 1);
    expect(setup.seq).toBe(d.seq);
    expect(setup.seed).toBe(NOW + ':delta:' + d.seq);
    expect(careerIdentityOf(setup.seed)).toBe(String(NOW));
    expect(setup.athletes[0].effective).toEqual(d.athleteAxes);
    expect(setup.rivalName).toBe(d.rivalName);
    expect(setup.partnerId).toBe(d.partnerId);
    // The exhibition projection of the un-prepared career (unifiedCareerSetup) and the persisted draft agree exactly.
    expect(setupDigestOf(sportingSetupFromCareer(career, 'balanced')!, 'pair-relative')).toBe(setupDigestOf(setup, 'pair-relative'));
    // A different tactic is a different setup (used below as the stale-preparation case).
    expect(setupDigestOf(sportingSetupFromCareer(career, 'net_pressure')!, 'pair-relative')).not.toBe(setupDigestOf(setup, 'pair-relative'));
    // Projection is read-only.
    const snapshot = JSON.stringify(prepared);
    sportingSetupFromCareer(prepared);
    expect(JSON.stringify(prepared)).toBe(snapshot);
  });

  it('(b, c) plays Auto and Assisted Control through the real kernel and both records verify by replay', () => {
    const setup = sportingSetupFromCareer(prepare(freshCareer()))!;
    const auto = playAs(setup, CANDIDATES[0]!);
    const assist = playAs(setup, CANDIDATES.find(c => c.id === 'assist-2')!);
    expect(inputCount(auto)).toBe(0);
    expect(usedManual(assist) && usedAim(assist)).toBe(true);
    for (const record of [auto, assist]) {
      expect(record.slot).toBe(setup.seed);
      const v = verifyLiveRecord(record, () => 0);
      expect(v.ok).toBe(true);
      if (!v.ok) continue;
      expect(v.outcome).toEqual(record.outcome);
      expect(v.points).toHaveLength(record.outcome.scoredPoints);
    }
    const manualEvents = (r: LiveMatchRecord) => { const v = verifyLiveRecord(r); return v.ok ? v.points.flatMap(p => p.events).filter(e => e.kind === 'authority' && e.authority === 'manual').length : -1; };
    expect(manualEvents(auto)).toBe(0);
    expect(manualEvents(assist)).toBeGreaterThan(0);
    // Deterministic: the same inputs on the same slot rebuild the same match id.
    expect(drive(new LiveMatchRecorder(setup), assisted(2)).build().matchId).toBe(assist.matchId);
  }, HEAVY);

  it('(d, e) wins and losses in Auto and Assisted Control settle through today\'s reward calculation exactly once', async () => {
    const ordinary = prepare(freshCareer());
    const champion = prepare(championCareer());
    const ordSetup = sportingSetupFromCareer(ordinary)!;
    const champSetup = sportingSetupFromCareer(champion)!;
    const cases = [
      { name: 'Auto win', hit: find(ordSetup, 'auto', won) ?? find(champSetup, 'auto', won) },
      { name: 'Auto loss', hit: find(champSetup, 'auto', o => !won(o)) ?? find(ordSetup, 'auto', o => !won(o)) },
      { name: 'Assisted win', hit: find(ordSetup, 'assisted', won) ?? find(champSetup, 'assisted', won) },
      { name: 'Assisted loss', hit: find(ordSetup, 'assisted', o => !won(o)) ?? find(champSetup, 'assisted', o => !won(o)) },
    ];
    for (const c of cases) {
      expect(c.hit, c.name + ' not produced by any candidate').toBeDefined();
      const record = c.hit!.record;
      const base = record.setup.champion ? champion : ordinary;
      const store = new DisposableCareer(base);
      const backend = new MemoryClaims();
      const results = await Promise.all(Array.from({ length: 6 }, () => settleLive(record, store, backend)));
      expect(results.filter(r => r.status === 'applied'), c.name).toHaveLength(1);
      expect(results.filter(r => r.status === 'duplicate')).toHaveLength(5);
      expect(await settleLive(record, store, backend)).toMatchObject({ status: 'duplicate', applied: true });
      expect(store.writes).toBe(1);
      const after = store.delta;
      const expected = settleWithLiveOutcome(base, record.outcome);
      expect(rewardOf(base, after)).toEqual(rewardOf(base, expected));
      expect(after.matchSeq).toBe(base.matchSeq + 1);
      expect(after.draft).toBeNull();
      expect(after.wins).toBe(base.wins + Number(won(record.outcome)));
      expect(after.last!.match.winner).toBe(won(record.outcome) ? 'player_pair' : 'opponent_pair');
      expect(after.last!.match.finalScore.gamesPlayer).toBe(record.outcome.finalScore.gamesPlayer);
      expect(after.athlete.economy.cashCents).toBeGreaterThan(base.athlete.economy.cashCents);
      expect(after.xp).toBeGreaterThan(base.xp);
      // Today's guard is also intact: the settled draft cannot be settled again through the legacy path.
      expect(settleDeltaMatch(after, 'balanced')).toBe(after);
    }
    expect(REWARDS_ENABLED).toBe(false);
  }, HEAVY);

  it('(i) parity: for the same outcome the live path grants exactly today\'s reward (ordinary wins and champion losses, every plan)', () => {
    for (const base of [freshCareer(), championCareer()]) {
      for (const plan of ['balanced', 'net_pressure', 'patient_defense'] as const) {
        const prepared = prepare(base, plan);
        const auto = prepared.draft!.choices[plan];
        const today = todayAuto(base, plan);
        const live = settleWithLiveOutcome(prepared, asLiveOutcome(auto));
        expect(rewardOf(base, live), plan).toEqual(rewardOf(base, today));
      }
    }
  });

  it('(i) parity on real verified records: a live set with the same score as today\'s Auto set settles to the identical reward', async () => {
    const matches: string[] = [];
    for (const [label, base, plan] of [['ordinary', freshCareer(), 'balanced'], ['champion', championCareer(), 'patient_defense'], ['champion', championCareer(), 'balanced']] as const) {
      const prepared = prepare(base, plan);
      const auto = prepared.draft!.choices[plan];
      const setup = sportingSetupFromCareer(prepared)!;
      const hit = find(setup, 'any', o => o.winner === (auto.winner === 'player_pair' ? 'near' : 'far')
        && o.finalScore.gamesPlayer === auto.finalScore.gamesPlayer && o.finalScore.gamesOpponent === auto.finalScore.gamesOpponent);
      if (!hit) continue;
      const store = new DisposableCareer(prepared);
      expect(await settleLive(hit.record, store, new MemoryClaims())).toMatchObject({ status: 'applied' });
      expect(rewardOf(base, store.delta), label + ' ' + plan + ' ' + hit.candidate.id).toEqual(rewardOf(base, todayAuto(base, plan)));
      matches.push(label + ':' + plan + ':' + hit.candidate.id);
    }
    // At least one real kernel set reproduced today's exact score; outcomes are searched, never assumed.
    expect(matches.length).toBeGreaterThan(0);
  }, HEAVY);

  it('progression: consecutive live wins advance the real career contracts up to the champion match', async () => {
    let state = freshCareer();
    const backend = new MemoryClaims();
    for (let i = 0; i < 6 && !canPlayChampion(state); i += 1) {
      const prepared = prepare(state);
      const hit = find(sportingSetupFromCareer(prepared)!, 'any', won);
      expect(hit, 'no live win for match ' + (i + 1)).toBeDefined();
      const store = new DisposableCareer(prepared);
      expect(await settleLive(hit!.record, store, backend)).toMatchObject({ status: 'applied' });
      expect(store.delta.matchSeq).toBe(state.matchSeq + 1);
      expect(store.delta.localWins).toBe(state.localWins + 1);
      expect(store.delta.archive!.eligibleSets).toBe(state.archive!.eligibleSets! + 1);
      state = store.delta;
    }
    expect(canPlayChampion(state)).toBe(true);
    const champ = sportingSetupFromCareer(prepare(state))!;
    expect(champ.champion).toBe(true);
    expect(champ.seq).toBe(state.matchSeq + 1);
    // Today's rewarded path still runs on a live-progressed career.
    expect(todayAuto(state).matchSeq).toBe(state.matchSeq + 1);
  }, HEAVY);

  it('(f) interruption: an abandoned set never settles; it resumes by replay to the same record, or is discarded and today\'s Auto settles the slot', async () => {
    const prepared = prepare(freshCareer());
    const setup = sportingSetupFromCareer(prepared)!;
    const kv = new MemKV();
    const realSave = serializeDelta(freshCareer());
    kv.setItem(REAL_SAVE_KEY, realSave);
    const policy = assisted(2);
    const uninterrupted = drive(new LiveMatchRecorder(setup), policy).build();

    const first = drive(new LiveMatchRecorder(setup), policy, 5);
    expect(first.finished).toBe(false);
    expect(() => first.build()).toThrow('set not finished');
    expect(saveCheckpoint(kv, first.checkpoint())).toBe(true);
    // Crash mid-point: an unfinished point is not part of the checkpoint, and nothing was claimed or written.
    const store = new DisposableCareer(prepared);
    const backend = new MemoryClaims();
    expect(await backend.list()).toEqual([]);
    expect(store.writes).toBe(0);

    const resumed = resumeRecorder(kv, setup)!;
    expect(resumed.attempts).toHaveLength(5);
    const record = drive(resumed, policy).build();
    expect(record.matchId).toBe(uninterrupted.matchId);
    clearCheckpoint(kv);
    expect(await settleLive(record, store, backend)).toMatchObject({ status: 'applied' });
    expect(store.writes).toBe(1);

    // Discard: the player abandons; the checkpoint is cleared, the draft stays pending and today's Auto settles the slot.
    const store2 = new DisposableCareer(prepared);
    expect(saveCheckpoint(kv, drive(new LiveMatchRecorder(setup), policy, 3).checkpoint())).toBe(true);
    clearCheckpoint(kv);
    expect(resumeRecorder(kv, setup)).toBeNull();
    expect(store2.delta.draft?.seq).toBe(setup.seq);
    expect(applyTodayAuto(store2)).toBe(true);
    // A late live record for the consumed slot is superseded and quarantined, never double-settled.
    const late = await settleLive(uninterrupted, store2, new MemoryClaims());
    expect(late).toMatchObject({ status: 'superseded' });
    expect(quarantine(kv, { at: 1, reason: 'superseded', slot: uninterrupted.slot, matchId: uninterrupted.matchId, superseded: true, record: uninterrupted })).toBe(true);
    expect(readQuarantine(kv)).toHaveLength(1);
    expect(store2.save!.ledger.map(e => e.source)).toEqual(['auto']);

    // A checkpoint from an older preparation (career moved on) is discarded instead of being resumed.
    expect(saveCheckpoint(kv, drive(new LiveMatchRecorder(setup), policy, 2).checkpoint())).toBe(true);
    expect(resumeRecorder(kv, sportingSetupFromCareer(prepare(store2.delta))!)).toBeNull();
    expect(kv.getItem(KEYS.inProgress)).toBeNull();
    expect(kv.getItem(REAL_SAVE_KEY)).toBe(realSave);
  }, HEAVY);

  it('(g) stale and reset state is rejected: stale preparation, consumed slot, reset identity, conflicting claim, tampering, crash recovery', async () => {
    const career = freshCareer();
    const prepared = prepare(career);
    const setup = sportingSetupFromCareer(prepared)!;
    const record = playAs(setup, CANDIDATES[0]!);
    const other = find(setup, 'assisted', o => o.winner !== record.outcome.winner || o.finalScore.gamesOpponent !== record.outcome.finalScore.gamesOpponent)!.record;

    // Stale preparation: a record minted for another tactic than the persisted draft.
    const staleSetup = sportingSetupFromCareer(career, 'net_pressure')!;
    const staleRecord = playAs(staleSetup, CANDIDATES[0]!);
    expect(staleRecord.slot).toBe(record.slot);
    const s1 = new DisposableCareer(prepared);
    expect(await settleLive(staleRecord, s1, new MemoryClaims())).toMatchObject({ status: 'superseded' });
    expect(s1.writes).toBe(0);
    // No preparation persisted: nothing reserves the slot, so a live record cannot create progress on its own.
    const s1b = new DisposableCareer(career);
    expect(await settleLive(record, s1b, new MemoryClaims())).toMatchObject({ status: 'superseded' });
    expect(s1b.writes).toBe(0);

    // Stale career revision: today's Auto consumed the slot first.
    const s2 = new DisposableCareer(prepared);
    expect(applyTodayAuto(s2)).toBe(true);
    expect(await settleLive(record, s2, new MemoryClaims())).toMatchObject({ status: 'superseded' });
    expect(s2.save!.ledger).toHaveLength(1);

    // Reset: a new career generation (different identity) never receives the old outcome.
    const s3 = new DisposableCareer(prepare(createArchiveCareer(NOW + 1, 'sport-stable')));
    expect(await settleLive(record, s3, new MemoryClaims())).toMatchObject({ status: 'orphaned' });
    expect(s3.writes).toBe(0);

    // Conflicting claim: another playthrough of the same slot was settled first.
    const s4 = new DisposableCareer(prepared);
    const backend = new MemoryClaims();
    const [x, y] = await Promise.all([settleLive(record, s4, backend), settleLive(other, s4, backend)]);
    expect([x.status, y.status].sort()).toEqual(['applied', 'conflict']);
    expect(s4.writes).toBe(1);

    // Tampering: a forged winner never claims the slot.
    const forged = { ...clone(record), outcome: { ...record.outcome, winner: record.outcome.winner === 'near' ? 'far' : 'near' } } as LiveMatchRecord;
    const s5 = new DisposableCareer(prepared);
    const b5 = new MemoryClaims();
    expect((await settleLive(forged, s5, b5)).status).toBe('rejected');
    expect(await b5.list()).toEqual([]);

    // Crash before the career write: the claim stays recoverable; a stale lease lets exactly one reconciler apply it once.
    const s6 = new DisposableCareer(prepared);
    const b6 = new MemoryClaims();
    s6.failWrites = true;
    expect(await settleLive(record, s6, b6, { now: () => 1000, owner: 'dead' })).toMatchObject({ status: 'pending' });
    s6.failWrites = false;
    const rec = (owner: string, now: number) => reconcile({ backend: b6, lock: noLock, apply: (r, o) => applyLive(s6, r, o), owner, career: s6, load: async () => record, now: () => now, leaseMs: 100 });
    expect((await rec('early', 1050)).finished).toEqual([]);
    const outs = await Promise.all(['r1', 'r2', 'r3'].map(o => rec(o, 5000)));
    expect(outs.flatMap(o => o.finished)).toEqual([record.matchId]);
    expect(s6.writes).toBe(1);
  }, HEAVY);

  it('(g) atomic authority path: one transaction settles a B+ payload; reset generations and stale writers fail closed', async () => {
    const prepared = prepare(freshCareer());
    const setup = sportingSetupFromCareer(prepared)!;
    const record = playAs(setup, CANDIDATES[0]!);
    const id = careerIdentityOf(record.slot);
    const settle = (au: MemoryAuthority, owner = 'tab-a') => {
      const v = verifyLiveRecord(record);
      if (!v.ok) throw new Error('record must verify');
      return au.settle({ careerId: id, slot: record.slot, matchId: record.matchId, outcomeDigest: record.outcomeDigest, owner, at: 1,
        mutate: payload => { const d = decideLive(JSON.parse(payload) as Envelope, record, v.outcome); return 'next' in d ? { payload: JSON.stringify(d.next) } : { reject: d.reject === 'already' ? 'already' : 'superseded' }; } });
    };
    const au = new MemoryAuthority();
    await au.adopt(id, JSON.stringify(envelope(prepared)));
    const oldRow = (await au.read(id))!;
    const results = await Promise.all([settle(au, 'a'), settle(au, 'b'), settle(au, 'c')]);
    expect(results.filter(r => r.status === 'applied')).toHaveLength(1);
    expect(results.filter(r => r.status === 'duplicate')).toHaveLength(2);
    const row = (await au.read(id))!;
    const settled = JSON.parse(row.payload) as Envelope;
    expect(settled.delta.matchSeq).toBe(setup.seq);
    expect(rewardOf(prepared, settled.delta)).toEqual(rewardOf(prepared, settleWithLiveOutcome(prepared, record.outcome)));
    // A stale tab still holding the pre-settlement revision cannot overwrite the settlement.
    expect(await au.commit(id, oldRow.rev, oldRow.payload)).toMatchObject({ ok: false, reason: 'stale' });
    // Mirror goes to the authority's own key, never the real save key.
    const kv = new MemKV();
    expect(await syncMirror(au, id, kv)).toBe('repaired');
    expect([...kv.data.keys()]).toEqual([authorityMirrorKey(id)]);
    // Reset fences the old generation: a record from it is orphaned.
    const au2 = new MemoryAuthority();
    await au2.adopt(id, JSON.stringify(envelope(prepared)));
    const r2 = (await au2.read(id))!;
    expect(await au2.resetCareer(id, r2.rev, String(NOW + 1), JSON.stringify(envelope(createArchiveCareer(NOW + 1, 'sport-stable'))))).toBe('reset');
    expect(await settle(au2)).toMatchObject({ status: 'orphaned' });
  }, HEAVY);

  it('(h) the real career save is never touched, and the current rewarded career and unrewarded exhibition keep working', () => {
    const kv = new MemKV();
    const real = freshCareer();
    const realRaw = serializeDelta(real);
    kv.setItem(REAL_SAVE_KEY, realRaw);
    const before = JSON.stringify(real);
    // Exhibition as shipped (cff8614): recorder only, no settlement call, no career write.
    const setup = sportingSetupFromCareer(deserializeDelta(kv.getItem(REAL_SAVE_KEY)!)!)!;
    const exhibition = playAs(setup, CANDIDATES[0]!);
    expect(verifyLiveRecord(exhibition).ok).toBe(true);
    expect(saveCheckpoint(kv, new LiveMatchRecorder(setup).checkpoint())).toBe(true);
    clearCheckpoint(kv);
    expect(kv.getItem(REAL_SAVE_KEY)).toBe(realRaw);
    expect(JSON.stringify(real)).toBe(before);
    expect([...kv.data.keys()]).toEqual([REAL_SAVE_KEY]);
    // Today's rewarded career on the same state is unchanged and its save stays loadable.
    const today = todayAuto(real);
    expect(today.matchSeq).toBe(1);
    expect(deserializeDelta(serializeDelta(today))).not.toBeNull();
    expect(REWARDS_ENABLED).toBe(false);
  }, HEAVY);

  it('GAP (blocks persistence, HOLD): today\'s save validator rejects a career whose last match came from the live kernel', () => {
    const prepared = prepare(freshCareer());
    const record = playAs(sportingSetupFromCareer(prepared)!, CANDIDATES[0]!);
    const live = settleWithLiveOutcome(prepared, record.outcome);
    expect(live.matchSeq).toBe(1);
    // deserializeDelta requires last.match to be a canonical recorded rally log (validRecordedMatch: non-empty legacy events).
    expect(deserializeDelta(serializeDelta(live))).toBeNull();
    // Localised: the same state with a canonical last match loads, so `last.match` is the only blocker found here.
    const canonical = { ...live, last: { ...live.last!, match: prepared.draft!.choices[prepared.draft!.plan] } };
    expect(deserializeDelta(serializeDelta(canonical))).not.toBeNull();
  });

  it('(h) after the whole proof, global storage (if the environment has one) is exactly as found', () => {
    expect(globalStorage ? { length: globalStorage.length, real: globalStorage.getItem(REAL_SAVE_KEY) } : null).toEqual(globalBefore);
  });

  it.todo('GAP: arena cups (cleared === 4), tour mastery and legacy technique mastery read legacy rally events; a live set must feed liveCupObjective instead (PR82 objectives.ts) before cups can be played live');
});
