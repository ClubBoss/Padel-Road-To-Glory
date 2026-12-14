import { describe, expect, it } from 'vitest';
import { stageSetup, type StageId } from '../livePractice/careerSetup';
import { MatchPlayback } from '../livePractice/playbackSpeed';
import { STEP, type PracticePoint } from '../livePractice/simulation';
import { DEFAULT_SCALE, LiveMatchRecorder, setupDigestOf, verifyLiveRecord, type LiveMatchRecord } from './record';
import { PHYSICAL_POWER_V1_SCALE, type ScaleId, type SportingSetup } from '../livePractice/sportingSetup';
import type { Styles } from '../livePractice/simulation';
import { MemoryAuthority } from './authority';
import { CandidateCareer } from './candidateCareer';
import { preparedLiveSetup } from './deltaAdapter';
import { playLiveSet } from './driver';
import { restoreCheckpoint } from './isolation';
import { AutoFinisher, finishAndSettle } from './finishAuto';

const STYLES: Styles[] = [{ near: 'balanced', far: 'balanced' }, { near: 'attacking', far: 'defensive' }, { near: 'defensive', far: 'attacking' }, { near: 'attacking', far: 'attacking' }];
const setupOf = (stage: StageId, tag: string, styles: Styles): SportingSetup => { const b = stageSetup(stage).setup; return { ...b, seed: b.seed + tag, styles } as SportingSetup; };
const SETS: { stage: StageId; tag: string; styles: Styles }[] = [];
for (const stage of ['early', 'intermediate', 'advanced'] as StageId[]) STYLES.forEach((styles, i) => SETS.push({ stage, tag: `#fa${i}`, styles }));
const mk = (s: typeof SETS[number], scale: ScaleId) => new LiveMatchRecorder(setupOf(s.stage, s.tag, s.styles), scale);
/** Deterministic manual-ish play for one tick (movement nudges; held racket pulses on physical executions). */
const manualStep = (p: PracticePoint, t: number) => {
  const phase = t % 150, move = t % 40 < 12 ? { x: p.ball.x > p.athletes[0]!.x ? 0.7 : -0.7, z: 0.2 } : null;
  if (p.racketVersion !== undefined && phase >= 60 && phase < 84) p.step(move, { x: 0.25, y: -0.8 }, { held: true });
  else p.step(move, null, p.racketVersion !== undefined ? { held: false } : undefined);
};
/** Plays `points` full points manually on a recorder. */
function manualPrefix(rec: LiveMatchRecorder, points: number) {
  for (let i = 0; i < points && !rec.finished; i++) { const p = rec.newPoint(); for (let t = 0; !p.result && t < 20000; t++) manualStep(p, t); rec.complete(p); }
  return rec;
}
/** The ORDINARY Auto continuation: exactly the loop playLiveSet('idle') runs, on an existing recorder and optionally an in-flight point. */
function ordinaryAuto(rec: LiveMatchRecorder, active?: PracticePoint): LiveMatchRecord {
  let point = active;
  while (!rec.finished) {
    point ??= rec.newPoint();
    while (!point.result && rec.withinBudget(point)) point.step(null, null, undefined);
    rec.complete(point); point = undefined;
  }
  return rec.build();
}
const sameRecord = (a: LiveMatchRecord, b: LiveMatchRecord) => { expect(JSON.stringify(a)).toBe(JSON.stringify(b)); expect(a.matchId).toBe(b.matchId); };

describe('P0.2 Finish Automatically (same-kernel)', () => {
  for (const scale of [DEFAULT_SCALE, PHYSICAL_POWER_V1_SCALE] as ScaleId[]) {
    it(`fresh reserved set: finish == ordinary Auto == playLiveSet('idle'), record for record (${scale})`, () => {
      for (const s of SETS) {
        const fin = new AutoFinisher(mk(s, scale));
        expect(fin.run()).toBe('finished');
        const rec = fin.record();
        sameRecord(rec, playLiveSet(setupOf(s.stage, s.tag, s.styles), scale, 'idle'));
        sameRecord(rec, ordinaryAuto(mk(s, scale)));
        expect(verifyLiveRecord(JSON.parse(JSON.stringify(rec)))).toMatchObject({ ok: true, outcome: rec.outcome });
        expect(fin.activeRally).toBe('none');
      }
    }, 60000);
  }

  it('partially played set: manual prefix is preserved verbatim and the rest equals ordinary Auto continuation', () => {
    for (const s of SETS.filter((_, i) => i % 2 === 0)) {
      const prefix = manualPrefix(mk(s, PHYSICAL_POWER_V1_SCALE), 7);
      expect(prefix.attempts.some(a => a.inputs.length > 0)).toBe(true); // real manual inputs were recorded
      const prefixAttempts = JSON.stringify(prefix.attempts);
      // Reload through the checkpoint, exactly as an interrupted match would.
      const restore = () => restoreCheckpoint(prefix.checkpoint(), prefix.setup, PHYSICAL_POWER_V1_SCALE)!;
      const fin = new AutoFinisher(restore());
      fin.run();
      const rec = fin.record();
      sameRecord(rec, ordinaryAuto(restore()));
      expect(JSON.stringify(rec.attempts.slice(0, 7))).toBe(prefixAttempts); // completed points & inputs untouched
      expect(fin.startAttempts).toBe(7);
      expect(rec.setup).toEqual(prefix.setup); // equipment, partner, tactic (styles) frozen
      expect(rec.setupDigest).toBe(setupDigestOf(prefix.setup, PHYSICAL_POWER_V1_SCALE));
      expect(verifyLiveRecord(JSON.parse(JSON.stringify(rec)))).toMatchObject({ ok: true });
    }
  }, 60000);

  it('active rally in memory: the same point continues under Auto from its exact state; manual prefix stays in the record', () => {
    let exercised = 0;
    for (const s of SETS) {
      const build = () => { const r = manualPrefix(mk(s, PHYSICAL_POWER_V1_SCALE), 3); const p = r.newPoint(); for (let t = 0; t < 330 && !p.result; t++) manualStep(p, t); return { r, p }; };
      const a = build(), b = build();
      if (a.p.result) continue; // this serve ended before the pause (fault/ace): not an in-flight rally
      exercised++;
      expect(a.p.inputs.length).toBeGreaterThan(0);
      const tickBefore = a.p.tick, scoreBefore = JSON.stringify(a.r.set.scoreAfter());
      const fin = new AutoFinisher(a.r, a.p);
      expect(fin.activeRally).toBe('continued');
      expect(fin.midRally).toBe(true);
      expect(JSON.stringify(a.r.set.scoreAfter())).toBe(scoreBefore); // the unfinished rally never changed the score
      fin.run();
      const rec = fin.record();
      sameRecord(rec, ordinaryAuto(b.r, b.p));
      expect(rec.attempts[3]!.inputs.length).toBeGreaterThan(0);
      expect(rec.attempts[3]!.ticks).toBeGreaterThan(tickBefore);
      expect(verifyLiveRecord(JSON.parse(JSON.stringify(rec)))).toMatchObject({ ok: true });
    }
    expect(exercised).toBeGreaterThanOrEqual(6);
  }, 120000);

  it('active rally not available (reload) or foreign: discarded, never scored, serve replayed fresh from the same seed', () => {
    const s = SETS[5]!;
    const prefix = manualPrefix(mk(s, PHYSICAL_POWER_V1_SCALE), 4);
    const cp = prefix.checkpoint();
    const live = restoreCheckpoint(cp, prefix.setup, PHYSICAL_POWER_V1_SCALE)!;
    const stale = live.newPoint(); for (let t = 0; t < 90; t++) manualStep(stale, t); // in-flight point, then "reload": it is not handed to the finisher
    const afterReload = new AutoFinisher(restoreCheckpoint(cp, prefix.setup, PHYSICAL_POWER_V1_SCALE)!);
    afterReload.run();
    sameRecord(afterReload.record(), ordinaryAuto(restoreCheckpoint(cp, prefix.setup, PHYSICAL_POWER_V1_SCALE)!));
    // A point from a DIFFERENT set is refused, reported as discarded, and cannot leak into the record.
    const other = mk(SETS[0]!, PHYSICAL_POWER_V1_SCALE).newPoint();
    const guarded = new AutoFinisher(restoreCheckpoint(cp, prefix.setup, PHYSICAL_POWER_V1_SCALE)!, other);
    expect(guarded.activeRally).toBe('discarded');
    guarded.run();
    sameRecord(guarded.record(), afterReload.record());
  });

  it('bounded processing chunks of any size give the identical record, and an interrupted chunked run resumes after reload', () => {
    const s = SETS[7]!;
    const ref = new AutoFinisher(mk(s, PHYSICAL_POWER_V1_SCALE)); ref.run();
    const want = ref.record();
    for (const slice of [1, 7, 64, 999, 3000, 100000]) {
      const fin = new AutoFinisher(mk(s, PHYSICAL_POWER_V1_SCALE));
      let calls = 0; while (fin.run(slice) === 'running') { calls++; if (slice === 1 && calls > 600) break; }
      if (slice === 1 && fin.status === 'running') { fin.run(); }
      sameRecord(fin.record(), want);
    }
    // Interrupt mid-run, persist only completed attempts, reload, finish: same as uninterrupted when the prefix was Auto.
    const first = new AutoFinisher(mk(s, PHYSICAL_POWER_V1_SCALE));
    first.run(2500);
    expect(first.status).toBe('running');
    const cp = first.rec.checkpoint();
    const resumed = new AutoFinisher(restoreCheckpoint(cp, first.rec.setup, PHYSICAL_POWER_V1_SCALE)!);
    resumed.run();
    sameRecord(resumed.record(), want);
  });

  it('1x/2x/3x playback pacing cannot change the record (ticks are fixed-step; pace only schedules them)', () => {
    const s = SETS[4]!;
    const want = (() => { const f = new AutoFinisher(mk(s, PHYSICAL_POWER_V1_SCALE)); f.run(); return f.record(); })();
    for (const speed of [1, 2, 3] as const) {
      const rec = mk(s, PHYSICAL_POWER_V1_SCALE), pb = new MatchPlayback(); pb.select(speed, { input: false, commitment: false });
      let point = rec.newPoint(), frames = 0;
      while (!rec.finished && frames++ < 1e6) {
        pb.run(0.0167 + (frames % 5) * 0.004, 0.85, () => !point.result, () => { point.step(null, null, undefined); return true; });
        if (point.result) { rec.complete(point); if (!rec.finished) { pb.reset(); point = rec.newPoint(); } }
      }
      sameRecord(rec.build(), want);
    }
    expect(STEP).toBeGreaterThan(0);
  }, 60000);

  it('resource failure is not a result: nothing is completed, claimed or rewarded, and the kernel point is not altered', async () => {
    const authority = new MemoryAuthority(), career = new CandidateCareer(authority);
    expect(await career.write(await career.open(1796800400000), { type: 'prepare', args: [false, 'balanced'] })).toBe('applied');
    const snap = await career.open();
    const long = new LiveMatchRecorder(setupOf('advanced', '#r373', { near: 'attacking', far: 'attacking' }), PHYSICAL_POWER_V1_SCALE, 'live-limits-2');
    const fin = new AutoFinisher(long);
    expect(fin.run()).toBe('resource_limit');
    expect(long.finished).toBe(false);
    expect(() => fin.record()).toThrow();
    const completedBefore = long.attempts.length;
    expect(fin.run()).toBe('resource_limit'); // sticky and idempotent
    expect(long.attempts.length).toBe(completedBefore);
    const out = await finishAndSettle(fin, career, snap.save.reservation!);
    expect(out).toEqual({ finish: 'resource_limit' });
    const after = await career.open();
    expect(after.row.rev).toBe(snap.row.rev); // career untouched
    expect(after.save.result ?? null).toBeNull();
    // Under the explicit v3 policy the SAME set finishes with the real outcome.
    const ok = new AutoFinisher(new LiveMatchRecorder(setupOf('advanced', '#r373', { near: 'attacking', far: 'attacking' }), PHYSICAL_POWER_V1_SCALE));
    expect(ok.run()).toBe('finished');
  }, 60000);

  it('settles exactly once: repeated clicks, four concurrent tabs claiming the same set, partial-prefix finish and reload', async () => {
    const authority = new MemoryAuthority(), career = new CandidateCareer(authority);
    expect(await career.write(await career.open(1796800400000), { type: 'prepare', args: [false, 'balanced'] })).toBe('applied');
    const snap = await career.open();
    const setup = preparedLiveSetup(snap.save.delta)!;
    const reservation = snap.save.reservation!;
    const frozenDraft = JSON.stringify(snap.save.delta.draft);
    // Manual prefix, interrupted, persisted.
    const prefix = manualPrefix(new LiveMatchRecorder(setup, PHYSICAL_POWER_V1_SCALE), 5);
    const cp = prefix.checkpoint();
    const tab = () => new AutoFinisher(restoreCheckpoint(cp, setup, PHYSICAL_POWER_V1_SCALE)!);
    const yielder = () => new Promise<void>(r => setTimeout(r, 0));
    // One finisher clicked three times shares one run.
    const one = tab();
    const [x, y, z] = await Promise.all([1, 2, 3].map(() => finishAndSettle(one, career, reservation, undefined, 500, yielder)));
    expect(x.finish).toBe('finished');
    expect(new Set([x, y, z].map(r => (r as { matchId: string }).matchId)).size).toBe(1);
    // Three further tabs race the same claim from the same checkpoint.
    const all = await Promise.all([tab(), tab(), tab()].map(f => finishAndSettle(f, career, reservation, undefined, 700, yielder)));
    const statuses = [x, y, z, ...all].map(r => (r.settle as { status: string }).status).sort();
    expect(statuses.filter(s => s === 'applied')).toHaveLength(1);
    expect(statuses.filter(s => s === 'duplicate')).toHaveLength(5);
    expect(new Set([x, ...all].map(r => (r as { matchId: string }).matchId)).size).toBe(1); // identical actual record from every tab
    const done = await new CandidateCareer(authority).open();
    expect(done.row.rev).toBe(snap.row.rev + 1); // one committed revision
    expect(done.save.delta).toMatchObject({ matchSeq: 1, draft: null });
    expect(done.save.result).toMatchObject({ source: 'live', receipt: { matchId: (x as { matchId: string }).matchId, reservation } });
    expect(frozenDraft).toContain(String(setup.partnerId)); // preparation (partner/tactic) was frozen when settled
    expect(setup.styles).toEqual(one.record().setup.styles);
    // Finishing again after settlement reaches no second reward.
    const again = await finishAndSettle(tab(), career, reservation);
    expect((again.settle as { status: string }).status).toBe('duplicate');
    expect((await career.open()).row.rev).toBe(snap.row.rev + 1);
  }, 120000);
});
