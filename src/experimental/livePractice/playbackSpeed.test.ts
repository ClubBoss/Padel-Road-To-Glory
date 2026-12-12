import { describe, expect, it } from 'vitest';
import { LIMITS, LiveMatchRecorder, verifyLiveRecord, type LiveMatchRecord } from '../liveSettlement/record';
import { stageSetup } from './careerSetup';
import { MatchPlayback, PLAYBACK_SPEEDS, type ManualState, type PlaybackSpeed } from './playbackSpeed';
import { PracticePoint, RACKET_POWER_V1, STEP, type Aim, type Direction, type RacketInput } from './simulation';
import { PHYSICAL_POWER_V1_SCALE, PHYSICAL_POWER_V2_SCALE, setupBuilds } from './sportingSetup';

const IDLE: ManualState = { input: false, commitment: false };
const PACE = 0.85;
const setup = stageSetup('intermediate').setup;
type TickInput = { move: Direction | null; aim: Aim | null; racket: RacketInput };
const AUTO: TickInput = { move: null, aim: null, racket: { held: false } };

/** Deterministic, jittery wall-clock frames (8–40 ms, occasionally a 250 ms stall), bounded like LivePractice. */
function frames(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const ms = s % 97 === 0 ? 250 : 8 + (s >>> 8) % 33;
    return Math.min(0.1, ms / 1000);
  };
}

/**
 * Mirrors the LivePractice frame: takeover check, then the scheduler runs every due tick, each sampling input for
 * exactly that tick. `input` resolves the input of a tick from the attempt index and tick number.
 */
function playSet(scale: typeof PHYSICAL_POWER_V1_SCALE | typeof PHYSICAL_POWER_V2_SCALE, speed: PlaybackSpeed, seed: number,
  input: (attempt: number, tick: number) => TickInput = () => AUTO) {
  const recorder = new LiveMatchRecorder(setup, scale);
  const playback = new MatchPlayback();
  playback.select(speed, IDLE);
  const frame = frames(seed);
  let ticks = 0;
  let framesRun = 0;
  while (!recorder.finished) {
    const point = recorder.newPoint();
    const attempt = recorder.attempts.length;
    playback.reset();
    while (!point.result) {
      expect(point.tick).toBeLessThan(LIMITS.maxTicksPerAttempt);
      framesRun += 1;
      ticks += playback.run(frame(), PACE, () => !point.result, () => {
        const next = input(attempt, point.tick + 1);
        point.step(next.move, next.aim, next.racket);
        return true;
      });
    }
    recorder.complete(point);
  }
  return { record: recorder.build(), ticks, framesRun };
}

const sporting = (record: LiveMatchRecord) => ({ matchId: record.matchId, outcome: record.outcome, outcomeDigest: record.outcomeDigest, attempts: record.attempts });

describe('Wave VI.A playback speed is scheduling only', () => {
  it('runs exactly the PR93 fixed-step loop at 1x', () => {
    const playback = new MatchPlayback();
    let legacy = 0;
    const frame = frames(7);
    for (let i = 0; i < 2000; i++) {
      const elapsed = frame();
      legacy += elapsed * PACE;
      let legacyTicks = 0;
      while (legacy >= STEP) { legacyTicks += 1; legacy -= STEP; }
      expect(playback.run(elapsed, PACE, () => true, () => true)).toBe(legacyTicks);
      expect(playback.accumulator).toBe(legacy);
    }
  });

  it('never skips or duplicates ticks and keeps catch-up bounded', () => {
    for (const speed of PLAYBACK_SPEEDS) {
      const playback = new MatchPlayback();
      playback.select(speed, IDLE);
      let ticks = 0;
      for (let i = 0; i < 600; i++) {
        const due = playback.run(0.1, 1, () => true, () => true);
        expect(due).toBeLessThanOrEqual(Math.ceil(0.1 * speed / STEP) + 1);
        ticks += due;
      }
      expect(Math.abs(ticks * STEP - 60 * speed)).toBeLessThanOrEqual(STEP);
    }
  });

  for (const scale of [PHYSICAL_POWER_V1_SCALE, PHYSICAL_POWER_V2_SCALE]) {
    it(`settles the same verified Auto career set at 1x, 2x and 3x (${scale})`, () => {
      const runs = PLAYBACK_SPEEDS.map(speed => playSet(scale, speed, 11 * speed));
      const [one, two, three] = runs;
      expect(verifyLiveRecord(one.record).ok).toBe(true);
      expect(sporting(two.record)).toEqual(sporting(one.record));
      expect(sporting(three.record)).toEqual(sporting(one.record));
      expect(two.ticks).toBe(one.ticks);
      expect(three.ticks).toBe(one.ticks);
      // The convenience is real: the same set needs about half and a third of the frames.
      expect(two.framesRun).toBeLessThan(one.framesRun * 0.6);
      expect(three.framesRun).toBeLessThan(one.framesRun * 0.4);
    });
  }
});

describe('Wave VI.A manual takeover', () => {
  it('restores 1x before the frame runs, never re-accelerates on release and refuses speed while manual', () => {
    const playback = new MatchPlayback();
    expect(playback.select(3, IDLE)).toBe(3);
    const held = { input: true, commitment: false };
    expect(playback.takeover(held)).toBe(true);
    expect(playback.speed).toBe(1);
    expect(playback.run(0.1, 1, () => true, () => true)).toBe(6);
    expect(playback.takeover(IDLE)).toBe(false);
    expect(playback.speed).toBe(1);
    expect(playback.next(held)).toBeNull();
    expect(playback.select(2, held)).toBe(1);
    expect(playback.select(3, { input: false, commitment: true })).toBe(1);
    expect(playback.next(IDLE)).toBe(2);
    expect(playback.select(2, IDLE)).toBe(2);
    expect(playback.next(IDLE)).toBe(3);
    playback.select(3, IDLE);
    expect(playback.next(held)).toBe(1); // slowing down is always allowed
    playback.reset();
    expect(playback.speed).toBe(3); // pause and lifecycle keep the explicit choice
    expect(playback.delay(700)).toBeCloseTo(233.33, 1);
  });

  it('reports an unresolved manual commitment until the player action is over', () => {
    const builds = setupBuilds(setup, PHYSICAL_POWER_V1_SCALE);
    const point = new PracticePoint('reach', 16, undefined, builds, 'near', undefined, RACKET_POWER_V1);
    for (let i = 0; i < 40; i++) point.step(null, null, { held: false });
    expect(point.manualCommitment).toBe(false);
    point.step({ x: 0.5, z: 0 }, null, { held: false });
    expect(point.manualCommitment).toBe(true);
    point.step(null, null, { held: false });
    expect(point.manualCommitment).toBe(false);
    point.step(null, { x: 0.2, y: -0.8 }, { held: true });
    expect(point.manualCommitment).toBe(true);
    for (let i = 0; i < 120 && !point.result; i++) point.step(null, null, { held: false });
    expect(point.manualCommitment).toBe(false);
  });

  it('a takeover at 3x replays identically when its resolved tick inputs are driven at 1x and 2x', () => {
    // Real input changes only between frames. Simulate a player who touches the court on the frame after tick 60 of
    // the second attempt, drags for 30 ticks and releases. The scheduler must restore 1x before that frame's ticks.
    const scale = PHYSICAL_POWER_V1_SCALE;
    const recorder = new LiveMatchRecorder(setup, scale);
    const playback = new MatchPlayback();
    playback.select(3, IDLE);
    const frame = frames(99);
    const speeds: PlaybackSpeed[] = [];
    let touchedAt = -1;
    let releasedAt = -1;
    while (!recorder.finished) {
      const point = recorder.newPoint();
      const attempt = recorder.attempts.length;
      playback.reset();
      while (!point.result) {
        const touching = attempt === 1 && point.tick >= 60 && (touchedAt < 0 || point.tick < touchedAt + 30);
        if (touching && touchedAt < 0) touchedAt = point.tick + 1;
        if (!touching && touchedAt > 0 && releasedAt < 0 && attempt === 1) releasedAt = point.tick + 1;
        const before = playback.speed;
        playback.takeover({ input: touching, commitment: point.manualCommitment });
        if (touching) expect(playback.speed).toBe(1);
        speeds.push(playback.speed);
        const due = playback.run(frame(), PACE, () => !point.result, () => {
          point.step(touching ? { x: 0.7, z: -0.2 } : null, null, { held: false });
          return true;
        });
        if (touching && before === 3) expect(due).toBeLessThanOrEqual(Math.ceil(0.1 * PACE / STEP) + 1);
      }
      recorder.complete(point);
    }
    expect(touchedAt).toBeGreaterThan(0);
    expect(releasedAt).toBeGreaterThan(touchedAt);
    // Released: never accelerated again by itself.
    const firstOne = speeds.indexOf(1);
    expect(firstOne).toBeGreaterThan(0);
    expect(speeds.slice(firstOne).every(s => s === 1)).toBe(true);
    const record = recorder.build();
    const moves = record.attempts[1].inputs.filter(i => i.move);
    expect(moves[0]?.tick).toBe(touchedAt);
    expect(record.attempts[1].inputs.some(i => i.racket?.swing !== undefined)).toBe(false); // no unintended swing
    expect(verifyLiveRecord(record).ok).toBe(true);

    // Resolved tick inputs: what the 3x session actually fed the kernel, keyed by attempt and tick.
    const resolved = new Map<string, Direction | null>();
    record.attempts.forEach((a, n) => { let move: Direction | null = null; for (const i of a.inputs) { if ('move' in i) move = i.move; resolved.set(`${n}:${i.tick}`, move); } });
    const lastMove = new Map<number, Direction | null>();
    const replayInput = (attempt: number, tick: number): TickInput => {
      const key = `${attempt}:${tick}`;
      if (resolved.has(key)) lastMove.set(attempt, resolved.get(key)!);
      return { move: lastMove.get(attempt) ?? null, aim: null, racket: { held: false } };
    };
    for (const speed of [1, 2] as const) {
      lastMove.clear();
      expect(sporting(playSet(scale, speed, 5 + speed, replayInput).record)).toEqual(sporting(record));
    }
  });
});
