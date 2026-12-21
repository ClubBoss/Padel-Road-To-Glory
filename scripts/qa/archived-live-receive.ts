// Dev-only H68 witness: no save/IndexedDB, career, settlement or browser imports.
import { deepStrictEqual } from 'node:assert';
import { createHash } from 'node:crypto';
import { readFileSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { replayPoint, type PracticePoint } from '../../src/experimental/livePractice/simulation';
import {
  D23_STAMINA_CAREER_KERNEL, LiveMatchRecorder, verifyLiveRecord, type LiveMatchRecord,
} from '../../src/experimental/liveSettlement/record';

type RecordPin = Readonly<{ matchId: string; rivalName: string }>;
type Replay = Parameters<typeof replayPoint>[0];
const selectors = ['deuce-receive', 'post-glass'] as const;
type Selector = typeof selectors[number];
type ScenarioMeta = RecordPin & { kernel: string; point: number; attempt: number; recordedInputCount: number };
type ArchiveEntry = RecordPin & { file: string; sha256: string; scenarios: Selector[] };
const MAX_ARCHIVES = 8;
const sha256 = /^[a-f0-9]{64}$/;
const object = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);
const nonempty = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;
const firstNearFloor = (point: PracticePoint) =>
  point.events.find(e => e.kind === 'surface' && e.surface === 'floor' && e.team === 'near');
const firstReturn = (point: PracticePoint) =>
  point.events.find(e => e.kind === 'stroke' && (e.actor === 'alex' || e.actor === 'mateo')) ?? null;
const snapshot = (point: Readonly<PracticePoint>, team?: 'far') => ({
  ball: { ...point.ball },
  athletes: point.athletes.filter(a => !team || a.team === team).map(({ id, x, z, vx, vz }) => ({ id, x, z, vx, vz })),
});
const unavailable = <T extends Selector>(scenario: T, reason: string) => ({ status: 'unavailable' as const, scenario, reason });
const verified = <T extends Selector>(scenario: T) => ({ status: 'verified' as const, scenario });

function validatedSelectors(raw: unknown): Selector[] {
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > selectors.length ||
      raw.some(k => !selectors.includes(k)) || new Set(raw).size !== raw.length)
    throw new Error('Expected distinct supported selectors: deuce-receive, post-glass');
  return raw as Selector[];
}

export function parseScenarioManifest(raw: unknown): ArchiveEntry[] {
  if (!object(raw) || !Array.isArray(raw.archives) || raw.archives.length < 1 || raw.archives.length > MAX_ARCHIVES)
    throw new Error('Expected a manifest with 1–8 detached archives');
  const ids = new Set<string>();
  return raw.archives.map(entry => {
    if (!object(entry) || !nonempty(entry.file) || !nonempty(entry.matchId) || !nonempty(entry.rivalName) ||
        typeof entry.sha256 !== 'string' || !sha256.test(entry.sha256))
      throw new Error('Each archive needs file, sha256, exact matchId, rivalName and selectors');
    if (ids.has(entry.matchId)) throw new Error('Duplicate archive matchId; group its selectors in one entry');
    ids.add(entry.matchId);
    return { file: entry.file, sha256: entry.sha256, matchId: entry.matchId,
      rivalName: entry.rivalName, scenarios: validatedSelectors(entry.scenarios) };
  });
}

function verifyArchive(source: unknown, pin: RecordPin) {
  if (!object(source) || !object(source.setup))
    throw new Error('Pass a detached LiveMatchRecord, not a career or checkpoint');
  const setup = source.setup;
  if (source.matchId !== pin.matchId || setup.rivalName !== pin.rivalName)
    throw new Error('Archive identity does not match the requested match and rival');
  if (setup.champion !== false || setup.bo3Leg !== undefined || setup.staminaCareerV1 !== 1 ||
      setup.a633CareerV1 !== undefined || source.kernelVersion !== D23_STAMINA_CAREER_KERNEL)
    throw new Error('Only ordinary Stamina (not A633, legacy, title or series) archives are supported');
  let result: ReturnType<typeof verifyLiveRecord>;
  try { result = verifyLiveRecord(source); }
  catch { throw new Error('Invalid record: malformed archive'); }
  if (!result.ok) throw new Error('Invalid record: ' + result.reason);
  return { record: source as unknown as LiveMatchRecord, points: result.points };
}

function contrastDeuce(original: PracticePoint, options: Replay, meta: ScenarioMeta) {
  const scenario = 'deuce-receive';
  const { serve } = options;
  if (!serve?.deuce || (serve.server !== 'mia' && serve.server !== 'leo') ||
      original.result?.reason === 'service_fault') return;
  const bounce = firstNearFloor(original);
  const service = original.events.find(e => e.kind === 'serve');
  const alex = options.builds?.alex;
  if (!bounce || !service || !alex) return;

  const fixed = { ...options, ticks: Math.min(options.ticks, bounce.tick + 100) };
  const originalSide = alex.courtSideV1 ?? 'left';
  const otherSide: 'left' | 'right' = originalSide === 'left' ? 'right' : 'left';
  const opposite = { ...fixed, builds: { ...fixed.builds, alex: { ...alex, courtSideV1: otherSide } } };
  const observe = (data: Replay) => {
    let serviceFrame: ReturnType<typeof snapshot> | undefined;
    let bounceBall: PracticePoint['ball'] | undefined;
    const point = replayPoint({ ...data, inspectTick: at => {
      if (at.tick === service.tick) serviceFrame = snapshot(at, 'far');
      if (at.tick === bounce.tick) bounceBall = { ...at.ball };
    }});
    return { point, serviceFrame, bounceBall, contact: firstReturn(point) };
  };
  const baseline = observe(fixed), alternative = observe(opposite);
  if (!baseline.serviceFrame || !baseline.bounceBall || !alternative.serviceFrame || !alternative.bounceBall)
    return unavailable(scenario, 'No matched serve and bounce in the bounded window');
  if (!isDeepStrictEqual(firstNearFloor(alternative.point), bounce) ||
      !isDeepStrictEqual(alternative.serviceFrame, baseline.serviceFrame) ||
      !isDeepStrictEqual(alternative.bounceBall, baseline.bounceBall))
    return unavailable(scenario, 'Court-side alternative changed the serve snapshot or first bounce');
  deepStrictEqual(baseline.point.events, original.events.filter(e => e.tick <= fixed.ticks));
  const repeat = replayPoint(opposite);
  deepStrictEqual(repeat.events, alternative.point.events, 'Alternative rally is not deterministic');
  deepStrictEqual(repeat.result, alternative.point.result, 'Alternative termination is not deterministic');
  if (!baseline.contact || !alternative.contact)
    return unavailable(scenario, 'No comparable return contact in the bounded window');
  return {
    ...verified(scenario), ...meta, serve, planStyleAtServe: options.styles?.near,
    firstBounce: bounce, baseline: { side: originalSide, contact: baseline.contact },
    alternative: { side: otherSide, contact: alternative.contact },
  };
}

function reproduceGlass(original: PracticePoint, options: Replay, meta: ScenarioMeta) {
  const contactIndex = original.events.findIndex(e => e.kind === 'stroke' && e.actor === 'alex' && e.offGlass);
  if (contactIndex < 0) return;
  const contact = original.events[contactIndex]!;
  let glass;
  for (let i = contactIndex - 1; i >= 0; i -= 1) {
    const e = original.events[i]!;
    if (e.kind === 'stroke') break;
    if (e.kind === 'surface' && e.team === 'near' && e.surface === 'glass') { glass = e; break; }
  }
  if (!glass) return;
  const observe = () => {
    let glassFrame: ReturnType<typeof snapshot> | undefined, contactFrame: ReturnType<typeof snapshot> | undefined;
    const exact = replayPoint({ ...options, ticks: contact.tick, inspectTick: at => {
      if (at.tick === glass.tick) glassFrame = snapshot(at);
      if (at.tick === contact.tick) contactFrame = snapshot(at);
    }});
    if (!glassFrame || !contactFrame) throw new Error('Missing recorded glass/contact frame');
    return { events: exact.events, glassFrame, contactFrame };
  };
  const replayed = observe();
  deepStrictEqual(replayed, observe(), 'Recorded glass phase is not deterministic');
  deepStrictEqual(replayed.events, original.events.filter(e => e.tick <= contact.tick), 'Archived glass contact differs');
  return { ...verified('post-glass'), ...meta, glass, contact };
}

const missing: Record<Selector, string> = {
  'deuce-receive': 'Verified archive has no scored, legal deuce receiving episode',
  'post-glass': 'Verified archive has no scored Alex contact after own glass',
};
type Receive = NonNullable<ReturnType<typeof contrastDeuce>>;
type Glass = NonNullable<ReturnType<typeof reproduceGlass>> | ReturnType<typeof unavailable<'post-glass'>>;

export function inspectArchivedScenarios(source: unknown, pin: RecordPin, rawScenarios: readonly string[]) {
  const wanted = validatedSelectors(rawScenarios);
  const { record, points } = verifyArchive(source, pin);
  const prefix = new LiveMatchRecorder(record.setup, record.scale, record.limits);
  let receive: Receive | undefined, glass: Glass | undefined;
  for (const [i, attempt] of record.attempts.entries()) {
    if (i === record.changeover?.afterAttempt && !prefix.chooseChangeover(record.changeover.plan))
      throw new Error('Archived plan change cannot be reconstructed');
    const options = { ...prefix.newPoint().replayData(), inputs: [...attempt.inputs], ticks: attempt.ticks };
    const original = replayPoint(options);
    const index = prefix.set.history.length;
    // Transient recorder reconstructs score/server/stamina; it is not a career commit.
    prefix.complete(original);
    if (prefix.set.history.length === index) continue;
    deepStrictEqual(original.events, points[index]?.events, 'Reconstructed point differs from verified archive');
    const meta = { ...pin, kernel: record.kernelVersion, point: index + 1, attempt: i + 1, recordedInputCount: attempt.inputs.length };
    if (!receive && wanted.includes('deuce-receive')) receive = contrastDeuce(original, options, meta);
    if (!glass && wanted.includes('post-glass')) glass = reproduceGlass(original, options, meta);
    if (wanted.every(k => k === 'deuce-receive' ? receive : glass)) break;
  }
  return wanted.map(k => k === 'deuce-receive' ? receive ?? unavailable(k, missing[k]) : glass ?? unavailable(k, missing[k]));
}

export function inspectArchivedReceive(source: unknown, pin: RecordPin) {
  const result = inspectArchivedScenarios(source, pin, ['deuce-receive'])[0]!;
  if (result.status === 'unavailable') throw new Error(result.reason);
  if (result.scenario !== 'deuce-receive') throw new Error('Unexpected archive selector result');
  const { status: _status, scenario: _scenario, ...legacyResult } = result;
  return legacyResult;
}

function loadBounded(file: string, maxBytes: number) {
  const stat = statSync(file);
  if (!stat.isFile() || stat.size > maxBytes) throw new Error('Expected a bounded regular JSON file');
  return readFileSync(file);
}

function readArchive(file: string, digest: string): unknown {
  const bytes = loadBounded(file, 4_000_000);
  if (createHash('sha256').update(bytes).digest('hex') !== digest) throw new Error('The supplied archive digest does not match');
  return JSON.parse(bytes.toString('utf8'));
}

function main(args: string[]) {
  if (args.length === 2 && args[0] === '--manifest' && args[1]) {
    const manifestFile = args[1];
    const entries = parseScenarioManifest(JSON.parse(loadBounded(manifestFile, 32_000).toString('utf8')));
    const report = entries.map(({ file, sha256: digest, matchId, rivalName, scenarios }) => ({
      matchId, rivalName, scenarios: inspectArchivedScenarios(readArchive(resolve(dirname(manifestFile), file), digest), { matchId, rivalName }, scenarios),
    }));
    console.log(JSON.stringify({ archives: report }, null, 2));
    return;
  }
  const [file, digest, matchId, rivalName] = args;
  if (args.length !== 4 || !file || !digest || !sha256.test(digest) || !matchId || !rivalName)
    throw new Error('Usage: tsx scripts/qa/archived-live-receive.ts --manifest <manifest.json>\n'
      + 'Or: tsx scripts/qa/archived-live-receive.ts <record.json> <sha256> <matchId> "<rivalName>"');
  console.log(JSON.stringify(inspectArchivedReceive(readArchive(file, digest), { matchId, rivalName }), null, 2));
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try { main(process.argv.slice(2)); }
  catch (error) { console.error(error instanceof Error ? error.message : error); process.exitCode = 1; }
}
