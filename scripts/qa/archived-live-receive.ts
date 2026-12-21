// Dev-only H68 witness: no save/IndexedDB, career, settlement or browser imports.
import { deepStrictEqual } from 'node:assert';
import { createHash } from 'node:crypto';
import { readFileSync, statSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { replayPoint, type PracticePoint } from '../../src/experimental/livePractice/simulation';
import {
  D23_STAMINA_CAREER_KERNEL, LiveMatchRecorder, verifyLiveRecord, type LiveMatchRecord,
} from '../../src/experimental/liveSettlement/record';

type RecordPin = Readonly<{ matchId: string; rivalName: string }>;
type SetupFields = Readonly<{ champion?: unknown; bo3Leg?: unknown; staminaCareerV1?: unknown; a633CareerV1?: unknown; rivalName?: unknown }>;
const object = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);
const firstNearFloor = (point: PracticePoint) =>
  point.events.find(e => e.kind === 'surface' && e.surface === 'floor' && e.team === 'near');
const firstReturn = (point: PracticePoint) =>
  point.events.find(e => e.kind === 'stroke' && (e.actor === 'alex' || e.actor === 'mateo')) ?? null;
const serverSnapshot = (point: Readonly<PracticePoint>) => ({
  ball: { ...point.ball },
  far: point.athletes.filter(a => a.team === 'far').map(({ id, x, z, vx, vz }) => ({ id, x, z, vx, vz })),
});

export function inspectArchivedReceive(source: unknown, pin: RecordPin) {
  if (!object(source) || !object(source.setup))
    throw new Error('Pass a detached LiveMatchRecord, not a career or checkpoint');
  const setup: SetupFields = source.setup;
  if (source.matchId !== pin.matchId || setup.rivalName !== pin.rivalName)
    throw new Error('Archive identity does not match the requested match and rival');
  if (setup.champion !== false || setup.bo3Leg !== undefined || setup.staminaCareerV1 !== 1 ||
      setup.a633CareerV1 !== undefined || source.kernelVersion !== D23_STAMINA_CAREER_KERNEL)
    throw new Error('Only ordinary Stamina (not A633, legacy, title or series) archives are supported');

  // Use the game's existing bounded verifier; never accept a hand-written score or an unfinished attempt.
  let verified: ReturnType<typeof verifyLiveRecord>;
  try { verified = verifyLiveRecord(source); }
  catch { throw new Error('Invalid record: malformed archive'); }
  if (!verified.ok) throw new Error('Invalid record: ' + verified.reason);
  const record = source as unknown as LiveMatchRecord;
  const prefix = new LiveMatchRecorder(record.setup, record.scale, record.limits);
  for (const [i, attempt] of record.attempts.entries()) {
    if (i === record.changeover?.afterAttempt && !prefix.chooseChangeover(record.changeover.plan))
      throw new Error('Archived plan change cannot be reconstructed');
    const options = { ...prefix.newPoint().replayData(), inputs: [...attempt.inputs], ticks: attempt.ticks };
    const original = replayPoint(options);
    const index = prefix.set.history.length;
    // A transient recorder reconstructs score, server and stamina from existing inputs. It is not a career commit.
    prefix.complete(original);
    const serve = options.serve;
    if (!serve?.deuce || (serve.server !== 'mia' && serve.server !== 'leo') ||
        original.result?.reason === 'service_fault' || prefix.set.history.length === index) continue;
    const bounce = firstNearFloor(original);
    const service = original.events.find(e => e.kind === 'serve');
    const alex = options.builds.alex;
    if (!bounce || !service || !alex) continue;
    deepStrictEqual(original.events, verified.points[index]?.events, 'Reconstructed point differs from verified archive');

    const fixed = { ...options, ticks: Math.min(attempt.ticks, bounce.tick + 100) };
    const originalSide = alex.courtSideV1 ?? 'left';
    const otherSide: 'left' | 'right' = originalSide === 'left' ? 'right' : 'left';
    const opposite = { ...fixed, builds: { ...fixed.builds, alex: { ...alex, courtSideV1: otherSide } } };
    const observe = (replay: typeof fixed) => {
      let serviceFrame: ReturnType<typeof serverSnapshot> | undefined;
      let bounceBall: PracticePoint['ball'] | undefined;
      const point = replayPoint({ ...replay, inspectTick: at => {
        if (at.tick === service.tick) serviceFrame = serverSnapshot(at);
        if (at.tick === bounce.tick) bounceBall = { ...at.ball };
      }});
      if (!serviceFrame || !bounceBall) throw new Error('No comparable serve and bounce within the replay window');
      return { point, serviceFrame, bounceBall };
    };
    const baseline = observe(fixed), alternative = observe(opposite);
    deepStrictEqual(firstNearFloor(alternative.point), bounce, 'The first legal bounce changed');
    deepStrictEqual(alternative.serviceFrame, baseline.serviceFrame, 'The incoming ball or serving position changed');
    deepStrictEqual(alternative.bounceBall, baseline.bounceBall, 'The ball at first bounce changed');
    deepStrictEqual(baseline.point.events, original.events.filter(e => e.tick <= fixed.ticks));
    const repeat = replayPoint(opposite);
    deepStrictEqual(repeat.events, alternative.point.events, 'Alternative rally is not deterministic');
    deepStrictEqual(repeat.result, alternative.point.result, 'Alternative termination is not deterministic');
    return {
      ...pin, kernel: record.kernelVersion, point: index + 1, attempt: i + 1, serve,
      planStyleAtServe: options.styles.near, recordedInputCount: options.inputs.length,
      firstBounce: bounce, baseline: { side: originalSide, contact: firstReturn(baseline.point) },
      alternative: { side: otherSide, contact: firstReturn(alternative.point) },
    };
  }
  throw new Error('Verified archive has no scored, legal deuce receiving episode');
}

function main(args: string[]) {
  const [file, digest, matchId, rivalName] = args;
  if (args.length !== 4 || !file || !digest || !/^[a-f0-9]{64}$/.test(digest) || !matchId || !rivalName)
    throw new Error('Usage: tsx scripts/qa/archived-live-receive.ts <record.json> <sha256> <matchId> "<rivalName>"');
  const stat = statSync(file);
  if (!stat.isFile() || stat.size > 4_000_000) throw new Error('Expected a detached record file of at most 4 MB');
  const bytes = readFileSync(file);
  if (createHash('sha256').update(bytes).digest('hex') !== digest) throw new Error('The supplied archive digest does not match');
  const source: unknown = JSON.parse(bytes.toString('utf8'));
  console.log(JSON.stringify(inspectArchivedReceive(source, { matchId, rivalName }), null, 2));
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try { main(process.argv.slice(2)); }
  catch (error) { console.error(error instanceof Error ? error.message : error); process.exitCode = 1; }
}
