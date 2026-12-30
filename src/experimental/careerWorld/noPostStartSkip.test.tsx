import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { newGame } from '../../../scripts/economy-pilot/playable';
import { MemoryAuthority } from '../liveSettlement/authority';
import { CANDIDATE_SLOT } from '../liveSettlement/candidateSave';
import { careerFiles, readCareerFile } from '../liveSettlement/careerFile';
import { CandidateCareer } from '../liveSettlement/candidateCareer';
import { preparedLiveSetup } from '../liveSettlement/deltaAdapter';
import { AutoFinisher } from '../liveSettlement/finishAuto';
import { restoreCheckpoint } from '../liveSettlement/isolation';
import { checkpointScale } from '../liveSettlement/finishCareer';
import { LiveMatchRecorder } from '../liveSettlement/record';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { lockDeltaTactic, prepareDeltaMatch, settleDeltaMatch } from '../w19/deltaEngine';
import { WaveX2Matchday } from '../waveX2/WaveX2Matchday';
import { matchIntent } from '../waveX2/waveX2Model';
import { allowCareerQuick, allowPlayerFinish, NO_POST_START_SKIP_DB_SUFFIX, noPostStartSkipTest } from './noPostStartSkip';

const NOW = 1_796_900_000_000;
const make = (authority: MemoryAuthority) => newGame(authority, 'rpg3', false, false, 2, true, true, true, true);
// Use the browser's reserved loopback origin.
const origin = ['http:', '', '127.0.0.1:6388'].join('/');
const flagged = new URL('/playtest?noPostStartSkipTest=1', origin);

it('admits the exact local opt-in and excludes release, other routes, other profiles and ambiguous marks', () => {
  expect(noPostStartSkipTest(flagged, false, true)).toBe(true);
  expect(noPostStartSkipTest(flagged, true, true)).toBe(false);
  expect(noPostStartSkipTest(flagged, false, false)).toBe(false);
  for (const url of [
    flagged.href.replace('127.0.0.1', 'localhost'),
    flagged.href.replace('/playtest', '/practice/live'),
    origin + '/playtest',
    flagged.href.replace('=1', '=0'),
    flagged.href + '&noPostStartSkipTest=1',
    flagged.href + '&livingHomeV1=1',
    flagged.href + '&returnStreakTest=1',
    flagged.href + '&rivalIdentityTest=1',
    flagged.href + '&localoffline=1',
  ]) expect(noPostStartSkipTest(new URL(url), false, true)).toBe(false);
});

it('gates both pause and request eligibility, retaining the Arena rule and handler-free Friendly and Practice', () => {
  for (const name of ['ordinary', 'title', 'ranked league', 'ranked cup', 'unmarked compatible carrier']) {
    const policy = { hasHandler: true, arenaCourt: false };
    expect(allowPlayerFinish(policy), name).toBe(true);
    expect(allowPlayerFinish({ ...policy, blocked: true }), name).toBe(false);
  }
  expect(allowPlayerFinish({ hasHandler: true, arenaCourt: true })).toBe(false);
  expect(allowPlayerFinish({ hasHandler: true, arenaCourt: false, changeover: true })).toBe(false);
  expect(allowPlayerFinish({ hasHandler: false, arenaCourt: false })).toBe(false);
});

it('allows Quick from its own pre-start preparation, rejects the saved-draft action and preserves resume and exact recovery', async () => {
  const authority = new MemoryAuthority(), career = make(authority);
  const start = await career.open(NOW);
  const reserved = await career.writeSnapshot(start, { type: 'prepare', args: [false, 'balanced'] });
  if (reserved.status !== 'applied') throw new Error(reserved.status);
  const { save } = reserved.snapshot;
  const setup = preparedLiveSetup(save.delta, save.rpg)!;
  expect(setup.courtLawV1).toBe(1);
  expect(allowCareerQuick(true, save, save.delta)).toBe(true);
  expect(allowCareerQuick(true, save, { ...save.delta })).toBe(false);
  expect(allowCareerQuick(true, save)).toBe(false);
  expect(allowCareerQuick(false, save)).toBe(true);
  const recorder = new LiveMatchRecorder(setup, CONVERGENCE_SCALE);
  const p = recorder.newPoint();
  while (!p.result && recorder.withinBudget(p)) p.step(null);
  recorder.complete(p);
  expect(await career.write(reserved.snapshot, { type: 'checkpoint', checkpoint: recorder.checkpoint() })).toBe('applied');
  const reopened = await make(authority).open(NOW);
  const resume = restoreCheckpoint(reopened.save.interrupted!.checkpoint, setup, CONVERGENCE_SCALE)!;
  expect(resume.checkpoint()).toEqual(recorder.checkpoint());
  expect(allowCareerQuick(true, reopened.save, reopened.save.delta)).toBe(false);

  const finisher = new AutoFinisher(resume);
  expect(await finisher.finish()).toBe('finished');
  const record = finisher.record();
  expect(await career.write(reopened, { type: 'checkpoint', checkpoint: resume.checkpoint(), finished: record })).toBe('applied');
  const unpaid = await make(authority).open(NOW);
  expect(unpaid.save.interrupted?.finished).toEqual(record);
  expect(allowCareerQuick(true, unpaid.save)).toBe(false);
  const claims = await Promise.all([
    career.settle(unpaid.save.interrupted!.finished!, unpaid.save.reservation!),
    career.settle(unpaid.save.interrupted!.finished!, unpaid.save.reservation!),
  ]);
  expect(claims.map(c => c.status).sort()).toEqual(['applied', 'duplicate']);
  const after = await career.open(NOW);
  expect(after.save.delta.matchSeq).toBe(start.save.delta.matchSeq + 1);

  const db = 'test-career' + NO_POST_START_SKIP_DB_SUFFIX;
  const files = careerFiles(career, db, 'unit', () => {}, () => ({ length: 0, key: () => null, getItem: () => null, setItem() {}, removeItem() {} }));
  const copy = await files.save();
  expect(JSON.parse(copy.text).career).toBe(after.row.payload);
  expect(files.read(copy.text)).toHaveProperty('glance');
  expect(readCareerFile('ordinary', copy.text, body => career.readForeign(body))).toEqual({ problem: 'foreign' });
  expect(files.read(copy.text.replace('padel-no-post-start-skip-test-career', 'padel-career'))).toEqual({ problem: 'foreign' });
}, 30_000);

it('hides the Matchday saved-draft Quick action without removing pre-start Quick or the saved Live action', async () => {
  const { save } = await new CandidateCareer(new MemoryAuthority()).open(NOW);
  const state = save.delta;
  const intent = matchIntent(state)!;
  const render = (drafted: boolean, test: boolean) => {
    const delta = drafted ? lockDeltaTactic(prepareDeltaMatch(state, false, 'balanced'), 'balanced') : state;
    const noop = () => undefined;
    return renderToStaticMarkup(<WaveX2Matchday state={delta} intent={intent}
      playtest living clubhouse premiumProgram liveOnly={false} ru={false} t={en => en}
      plan="balanced" disabled={false} pending={false} canPlayLive
      allowSavedDraftQuick={allowCareerQuick(test, { ...save, delta })}
      onSelectPlan={noop} onPlay={noop} onQuick={noop} onStartLive={noop}
      onCanonical={noop} onDiscard={noop} onRecover={noop} onStartTour={noop} onCancelTour={noop} />);
  };
  expect(render(false, true)).toContain('data-testid="wx-quick-result"');
  expect(render(true, false)).toContain('data-testid="wx-canonical-result"');
  expect(render(true, true)).not.toContain('data-testid="wx-canonical-result"');
  expect(render(true, true)).toContain('data-testid="wx-play-live"');
});

it('preserves the legacy unmarked title setup as a resumable competitive set', async () => {
  const career = new CandidateCareer(new MemoryAuthority());
  const { save } = await career.open(NOW);
  let delta = save.delta;
  for (let i = 0; i < 8 && delta.localWins < 2; i++) {
    delta = settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(delta, false, 'balanced'), 'balanced'), 'balanced');
  }
  delta = lockDeltaTactic(prepareDeltaMatch(delta, true, 'balanced'), 'balanced');
  expect(delta.draft?.champion).toBe(true);
  expect(preparedLiveSetup(delta)?.courtLawV1).toBeUndefined();
  expect(preparedLiveSetup(delta)).not.toBeNull();
  expect(allowCareerQuick(true, { ...save, delta })).toBe(false);
});

it('rejects fresh and interrupted ranked reservations and keeps no-court Arena Quick', async () => {
  const { save } = await make(new MemoryAuthority()).open(NOW);
  const ordinary = lockDeltaTactic(prepareDeltaMatch(save.delta, false, 'balanced'), 'balanced');
  const recorder = new LiveMatchRecorder(preparedLiveSetup(ordinary)!, CONVERGENCE_SCALE);
  const rankedLeague = { ...ordinary.draft!, rankedEventV1: { ordinal: 1, leg: 0 as const, rivalId: 'pair-a' } };
  const rankedCup = { ...ordinary.draft!, rankedCupEventV1: { format: 'cup-v1' as const, ordinal: 1, leg: 0 as const, rivalId: 'pair-a' } };
  // Controlled Matchday projections. They exercise the request policy without
  // awarding any titles or constructing historical save bytes.
  const crown = { ...save.delta, cleared: 4, localWins: 2, titles: 4 };
  const arenaQuick = lockDeltaTactic(prepareDeltaMatch(crown, true, 'balanced', 'glass'), 'balanced');
  expect(arenaQuick.draft?.arenaEvent).toBe('glass');
  expect(preparedLiveSetup(arenaQuick)).toBeNull();
  const arenaLive = { ...arenaQuick, draft: { ...arenaQuick.draft!, lateLiveV1: 1 as const, courtLawV1: 2 as const } };
  expect(preparedLiveSetup(arenaLive)?.courtLawV1).toBe(2);

  for (const delta of [{ ...ordinary, draft: rankedLeague }, { ...ordinary, draft: rankedCup }, arenaLive]) {
    const reserved = { ...save, reservation: 2, delta };
    const resumed = { ...reserved, interrupted: { checkpoint: recorder.checkpoint() } };
    expect(allowCareerQuick(true, reserved, delta)).toBe(false);
    expect(allowCareerQuick(true, reserved)).toBe(false);
    expect(allowCareerQuick(true, resumed)).toBe(false);
    expect(allowCareerQuick(false, reserved)).toBe(true);
  }
  const classic = { ...save, reservation: 2, delta: arenaQuick };
  expect(allowCareerQuick(true, classic, arenaQuick)).toBe(true);
  expect(allowCareerQuick(true, classic)).toBe(true);
});

it.skipIf(!process.env.PADEL_SKIP_QA_ROOT)('accepts a signed interrupted title carrier and restores its exact two-attempt prefix', async () => {
  const path = process.env.PADEL_SKIP_QA_ROOT + '/fixtures/actual-interrupted-8.json';
  const carrier = JSON.parse(readFileSync(path, 'utf8'));
  const row = carrier.row ?? carrier.career[0], authority = new MemoryAuthority();
  await authority.adopt(CANDIDATE_SLOT, row.payload);
  const { save } = await make(authority).open(NOW);
  const setup = preparedLiveSetup(save.delta, save.rpg)!;
  const saved = save.interrupted!.checkpoint;
  const resumed = restoreCheckpoint(saved, setup, checkpointScale(setup, saved)!)!;
  expect(resumed.attempts).toHaveLength(2);
  expect(resumed.checkpoint().attempts).toEqual(saved.attempts);
  expect(allowCareerQuick(true, save)).toBe(false);
  expect((await authority.read(CANDIDATE_SLOT))?.payload).toBe(row.payload);
});
