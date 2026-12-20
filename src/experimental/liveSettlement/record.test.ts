import { describe, expect, it } from 'vitest';
import { validShortSet } from '../../core/match/scoreValidation';
import type { MatchScoreEvent } from '../../core/match/contracts';
import { LiveSet } from '../livePractice/liveSet';
import { stageSetup, STAGE_IDS } from '../livePractice/careerSetup';
import { digestOf } from './digest';
import { playLiveSet } from './driver';
import { TICK_TOLERANCE, LIVE_ENGINE, LiveMatchRecorder, checkRecordShape, CURRENT_KERNEL_VERSION, PINNED_FINGERPRINT, kernelDrifted, kernelFingerprint, registerKernelVersion, rewardInput, reviewLiveRecord, verifyLiveRecord, type LiveMatchRecord } from './record';
import { PracticePoint, replayPoint } from '../livePractice/simulation';

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
/** Re-seal a tampered record so its digests are self-consistent: only replay can catch it. */
import { setupDigestOf } from './record';
function reseal(r: LiveMatchRecord): LiveMatchRecord {
  const outcomeDigest = digestOf(r.outcome);
  const setupDigest = setupDigestOf(r.setup, r.scale);
  return { ...r, setupDigest, outcomeDigest, matchId: digestOf({ setupDigest, attempts: r.attempts, outcome: r.outcome }) };
}

describe('live match record', () => {
  const records = Object.fromEntries(STAGE_IDS.map(s => [s, playLiveSet(stageSetup(s).setup)])) as Record<typeof STAGE_IDS[number], LiveMatchRecord>;

  it('carries its own truthful engine identity and never fabricates causal data', () => {
    for (const r of Object.values(records)) {
      expect(r.engine).toBe(LIVE_ENGINE);
      const text = JSON.stringify(r);
      expect(text).not.toContain('causalExchange');
      // The setup may echo the CAREER's engine as context; the record's own identity is live_kernel_v1 and nothing else.
      expect(text.match(/"engine":"[a-z_0-9]+"/g)).toEqual(['"engine":"live_kernel_v1"']);
      expect(r.engine).not.toBe('causal_v4');
      expect(r.setup.seed).toBe(r.slot);
    }
  });

  it('verifies by replay for early, intermediate and advanced careers and is deterministic', () => {
    for (const stage of STAGE_IDS) {
      const result = verifyLiveRecord(records[stage]);
      expect(result.ok).toBe(true);
      if (result.ok) expect(digestOf(result.outcome)).toBe(records[stage].outcomeDigest);
      expect(digestOf(playLiveSet(stageSetup(stage).setup))).toBe(digestOf(records[stage]));
    }
  });

  it('samples selected positions only for a verified scored point; settlement output is unchanged', () => {
    const r = records.early;
    const baseline = verifyLiveRecord(r, () => 0);
    const review = reviewLiveRecord(r);
    expect(review.ok && baseline.ok).toBe(true);
    if (!review.ok || !baseline.ok) throw new Error('Expected verified record');
    expect(review.points).toEqual(baseline.points);
    expect(Object.keys(baseline)).not.toContain('pairAt');
    const alexStrike = (event:typeof review.points[number]['events'][number]) =>
      event.kind === 'stroke' && event.actor === 'alex' && event.incoming > 0;
    const point = review.points.findIndex(p => p.events.some(alexStrike));
    const contact = review.points[point]?.events.find(alexStrike);
    if (!contact || contact.kind !== 'stroke') throw new Error('Expected actual Alex contact');
    const pose = review.pairAt(point, [contact.tick]).get(contact.tick);
    expect(pose).toBeDefined();
    // Athlete and ball positions differ, but their displacement is the recorded reach.
    // Reach includes height, so horizontal distance cannot exceed it.
    expect(Math.hypot(pose!.alex.x-contact.x,pose!.alex.z-contact.z)).toBeLessThanOrEqual(contact.reach+1e-8);
    expect(pose!.mateo).not.toEqual(pose!.alex);
    expect(review.pairAt(point,[contact.tick]).get(contact.tick)).toEqual(pose);
    expect(review.pairAt(-1,[contact.tick]).size).toBe(0);
    expect(reviewLiveRecord({...r,outcomeDigest:'changed'})).toMatchObject({ok:false});
  });

  it('exposes only winner and final score to the reward path', () => {
    const r = records.early;
    expect(Object.keys(rewardInput(r.outcome)).sort()).toEqual(['finalScore', 'winner']);
  });

  it('keeps a record under its limits and cheap to check without replay', () => {
    for (const r of Object.values(records)) {
      expect(JSON.stringify(r).length).toBeLessThan(80_000);
      expect('ok' in checkRecordShape(r)).toBe(false);
    }
  });

  it('rejects tampering, including a self-consistent forgery that only replay can catch', () => {
    const base = records.intermediate;
    const flipWinner = clone(base); (flipWinner.outcome as { winner: string }).winner = base.outcome.winner === 'near' ? 'far' : 'near';
    expect(verifyLiveRecord(reseal(flipWinner))).toMatchObject({ ok: false, reason: 'outcome_mismatch' });
    expect(verifyLiveRecord(flipWinner)).toMatchObject({ ok: false });

    const tick = clone(base); (tick.attempts[2] as { ticks: number }).ticks += TICK_TOLERANCE + 50;
    expect(verifyLiveRecord(reseal(tick))).toMatchObject({ ok: false });

    const inputs = clone(base); (inputs.attempts[0]!.inputs as unknown[]).length = 0;
    expect(verifyLiveRecord(reseal(inputs))).toMatchObject({ ok: false });

    const setup = clone(base); (setup.setup.athletes[0].effective as { power: number }).power += 3;
    expect(verifyLiveRecord(setup)).toMatchObject({ ok: false, reason: 'setup_digest' });
    // A re-sealed different setup is simply a different match: it replays (or not) on its own terms and has a different matchId.
    expect(reseal(setup).matchId).not.toBe(base.matchId);
  });

  it('refuses a live record relabelled as the career engine, an unknown version, or a broken schedule', () => {
    const base = records.early;
    expect(verifyLiveRecord({ ...clone(base), engine: 'causal_v4' })).toMatchObject({ ok: false, reason: 'engine_mismatch' });
    expect(verifyLiveRecord({ ...clone(base), rulesVersion: 2 })).toMatchObject({ ok: false, reason: 'unsupported_version', recoverable: true });
    const swapped = clone(base); (swapped.attempts[0]!.spec as { deuce: boolean }).deuce = !swapped.attempts[0]!.spec.deuce;
    expect(verifyLiveRecord(reseal(swapped))).toMatchObject({ ok: false, reason: 'schedule' });
    const truncated = clone(base); (truncated as unknown as { attempts: unknown[] }).attempts = truncated.attempts.slice(0, -1);
    expect(verifyLiveRecord(reseal(truncated))).toMatchObject({ ok: false });
    const extra = clone(base); (extra as unknown as { attempts: unknown[] }).attempts = [...extra.attempts, extra.attempts[0]];
    expect(verifyLiveRecord(reseal(extra))).toMatchObject({ ok: false });
    expect(verifyLiveRecord(null)).toMatchObject({ ok: false });
    expect(verifyLiveRecord('x')).toMatchObject({ ok: false });
  });

  it('refuses a point the recorder did not hand out (the UI cannot choose seeds, styles, builds or serve)', () => {
    const setup = stageSetup('early').setup;
    const rec = new LiveMatchRecorder(setup);
    const n = rec.next();
    const run = (p: PracticePoint) => { for (let t = 0; t < 6000 && !p.result; t += 1) p.step(null); return p; };
    expect(() => rec.complete(run(new PracticePoint('serve', 16, n.styles, n.builds, 'near', n.spec)))).toThrow('not created by this recorder');
    expect(() => rec.complete(run(new PracticePoint('serve', n.seed, { near: 'attacking', far: 'attacking' }, n.builds, 'near', n.spec)))).toThrow('not created');
    expect(() => rec.complete(run(new PracticePoint('serve', n.seed, n.styles, { alex: { power: 10, agility: 10, control: 10 } }, 'near', n.spec)))).toThrow('not created');
    expect(rec.attempts).toHaveLength(0);
    expect(() => rec.complete(run(rec.newPoint()))).not.toThrow();
    expect(rec.attempts).toHaveLength(1);
  });

  it('derives seeds, so a record cannot be assembled from chosen seeds', () => {
    const rec = new LiveMatchRecorder(stageSetup('early').setup);
    const a = rec.next(), b = new LiveMatchRecorder(stageSetup('early').setup).next();
    expect(a.seed).toBe(b.seed);
    expect(a.seed).toBeGreaterThan(0);
  });
});

describe('replay compatibility across immutable kernel versions', () => {
  const rec = playLiveSet(stageSetup('early').setup);
  it('names an explicit immutable kernel version; the fingerprint is only a diagnostic', () => {
    expect(rec.kernelVersion).toBe(CURRENT_KERNEL_VERSION);
    expect(rec.kernelFingerprint).toBe(kernelFingerprint());
  });
  it('drift diagnostic: warns, and fails only when KERNEL_PIN_STRICT=1 (the fingerprint is environment-sensitive, so it is never identity)', () => {
    if (process.env.KERNEL_PIN_STRICT === '1') expect(kernelFingerprint()).toBe(PINNED_FINGERPRINT[CURRENT_KERNEL_VERSION]);
    else if (kernelDrifted()) console.warn('kernel fingerprint differs from the pin for ' + CURRENT_KERNEL_VERSION + ': new kernel version needed if the kernel changed, otherwise an engine difference');
    expect(kernelFingerprint()).toMatch(/^[0-9a-f]{14}$/);
  });
  it('keeps (recoverable) a record minted under an unknown kernel version instead of misjudging it', () => {
    expect(verifyLiveRecord({ ...clone(rec), kernelVersion: 'live-kernel-0' })).toMatchObject({ ok: false, reason: 'kernel_mismatch', recoverable: true });
    expect(verifyLiveRecord({ ...clone(rec), kernelVersion: undefined })).toMatchObject({ ok: false, reason: 'kernel_mismatch' });
  });
  it('verifies an old-version record once its frozen replayer is registered, and versions cannot be re-registered', () => {
    const old = { ...clone(rec), kernelVersion: 'live-kernel-0b' };
    registerKernelVersion('live-kernel-0b', replayPoint);
    expect(verifyLiveRecord(old).ok).toBe(true);
    expect(() => registerKernelVersion('live-kernel-0b', replayPoint)).toThrow('already registered');
    expect(() => registerKernelVersion(CURRENT_KERNEL_VERSION, replayPoint)).toThrow('already registered');
  });
  it('a fingerprint that disagrees does not change which replayer is used', () => {
    expect(verifyLiveRecord({ ...clone(rec), kernelFingerprint: 'ffffffffffffff' }).ok).toBe(true);
  });
});

describe('one shared scoring implementation (temporary equivalence proof)', () => {
  // Independent reference of the accepted short-set rules.
  function reference(winners: ('near' | 'far')[]) {
    let p = 0, o = 0, gp = 0, go = 0, done = false;
    for (const w of winners) {
      if (done) return { done, gp, go, extra: true };
      w === 'near' ? p++ : o++;
      const tie = gp === 4 && go === 4;
      if (tie) { if (Math.max(p, o) >= 7 && Math.abs(p - o) >= 2) { p > o ? gp++ : go++; done = true; } }
      else if (p === 4 || o === 4) { p === 4 ? gp++ : go++; p = 0; o = 0; done = Math.max(gp, go) >= 4 && Math.abs(gp - go) >= 2; }
    }
    return { done, gp, go, extra: false };
  }
  it('LiveSet, the core validShortSet and an independent reference agree on 3000 random sets', () => {
    let seed = 7;
    const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    for (let n = 0; n < 3000; n += 1) {
      const bias = 0.2 + rnd() * 0.6;
      const set = new LiveSet(rnd() < 0.5 ? 'near' : 'far');
      const winners: ('near' | 'far')[] = [];
      const events: MatchScoreEvent[] = [];
      while (!set.winner && winners.length < 200) {
        const w = rnd() < bias ? 'near' : 'far';
        const spec = set.next();
        set.record({ winner: w, reason: 'second_bounce' }, 3);
        winners.push(w);
        events.push({ eventIndex: events.length, pointNumber: events.length + 1, rallyLength: 3, winningPair: w === 'near' ? 'player_pair' : 'opponent_pair', shotType: 'volley', scoreAfter: set.scoreAfter(), commentary: '' } as MatchScoreEvent);
        void spec;
      }
      const ref = reference(winners);
      expect(ref.done).toBe(set.winner !== undefined);
      expect(set.games.near).toBe(ref.gp); expect(set.games.far).toBe(ref.go);
      expect(validShortSet(events)).toBe(true);
    }
  });
});
