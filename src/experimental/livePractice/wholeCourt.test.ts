import { beforeAll, expect, it } from 'vitest';
import { ordinaryCourtVenue } from './ordinaryCourtVenue';
import { careerAt } from '../../../scripts/match-depth';
import { newGame } from '../../../scripts/economy-pilot/playable';
import { BASE_SEED } from '../../../scripts/economy-pilot/trace';
import type { IncSave } from '../incrementalV02/extension';
import { MemoryAuthority } from '../liveSettlement/authority';
import type { CandidateAction } from '../liveSettlement/candidateCareer';
import { CANDIDATE_SLOT, encodeCandidate } from '../liveSettlement/candidateSave';
import { preparedLiveSetup } from '../liveSettlement/deltaAdapter';
import { D23_SPORTING_CHOICE_CAREER_KERNEL, D23_VISION_RANKED_EVENT_KERNEL, LiveMatchRecorder, verifyLiveRecord } from '../liveSettlement/record';
import { rankedLegFromRecord } from '../longTerm/rankedEventMark';
import { worldCourtPolicy, worldCourtProfile } from '../longTerm/worldCourtProfile';
import { npcPopulation } from '../longTerm/npcWorld';
import { worldCourtStyleKind } from '../longTerm/worldCourtAdmission';
import { CONVERGENCE_SCALE, executionForSetup, validStaminaCareerSetup, type SportingSetup } from './sportingSetup';
import { RACKET_D23_STAMINA_A633_TECHNIQUES_V2, RACKET_SPORTING_CHOICE_CAREER_V1 } from './simulation';

let save: IncSave;
beforeAll(async () => {
  save = (await careerAt(BASE_SEED, [60]))[0]!;
  const s = save.delta;
  save = { ...save, delta: { ...s, localWins: 2, tour: s.tour ? { ...s.tour, active: undefined } : s.tour } } as IncSave;
});
const LATE = { postCrownLive: true, courtSideV1: 'right' } as const;
async function open(...actions: CandidateAction[]) { return openSave(save, ...actions); }
async function openSave(from: IncSave, ...actions: CandidateAction[]) {
  const a = new MemoryAuthority(); await a.adopt(CANDIDATE_SLOT, encodeCandidate(from));
  const c = newGame(a, 'rpg3', false, false, 2, true, true, true, true); let snap = await c.open(save.delta.athlete.createdAtMs);
  for (const action of actions) { const r = await c.writeSnapshot(snap, action); if (r.status !== 'applied') throw new Error(`${action.type} ${r.status}`); snap = r.snapshot; }
  return { a, c, snap, setup: preparedLiveSetup(snap.save.delta, snap.save.rpg)! };
}
/** A career that entered the first World League, before it had divisions, and has its event still open. */
const league = () => openSave({ ...save, rankedWorldV1: { v: 1, identity: save.identity, nextOrdinal: 2, completed: [], cancelled: [], active: { ordinal: 1, startedSeq: save.delta.matchSeq, legs: [] } } } as IncSave, { type: 'prepare-ranked-world', ordinal: 1, leg: 0, plan: 'balanced', courtSideV1: 'right' });
function played(setup: SportingSetup) {
  const r = new LiveMatchRecorder(setup, CONVERGENCE_SCALE);
  while (!r.finished) { const p = r.newPoint(); while (!p.result && r.withinBudget(p)) p.step(null, null); r.complete(p); }
  return r;
}

it('gives a league set the same court as an ordinary one, and it survives saving and settling', async () => {
  const { a, c, setup } = await league();
  expect(setup).toMatchObject({ wholeCourtV1: 1, manualServiceCareerV1: 6, placeLawV1: 1, rankedEventV1: { ordinal: 1, leg: 0 } }); expect(setup.callV1).toBeUndefined();
  expect(executionForSetup(setup, CONVERGENCE_SCALE)).toBe(RACKET_SPORTING_CHOICE_CAREER_V1);
  const again = newGame(a, 'rpg3', false, false, 2, true, true, true, true), snap = await again.open(save.delta.athlete.createdAtMs);
  expect(preparedLiveSetup(snap.save.delta, snap.save.rpg)).toEqual(setup);
  const r = played(setup), record = r.build();
  expect(record.kernelVersion).toBe(D23_SPORTING_CHOICE_CAREER_KERNEL);
  expect(verifyLiveRecord(record).ok).toBe(true);
  expect(rankedLegFromRecord(record, record.outcome)).toMatchObject({ eventOrdinal: 1, legIndex: 0 });
  const stored = await c.writeSnapshot(snap, { type: 'checkpoint', checkpoint: r.checkpoint(), finished: record });
  expect(stored.status).toBe('applied');
  if (stored.status !== 'applied') return;
  expect((await c.settle(record, stored.snapshot.save.reservation!)).status).toBe('applied');
  const after = await again.open(save.delta.athlete.createdAtMs);
  expect(after.save.delta.matchSeq).toBe(save.delta.matchSeq + 1);
  expect(after.save.rankedWorldV1?.active?.legs).toHaveLength(1);
}, 60_000);

it('gives a club evening the same court and leaves an ordinary set without the mark', async () => {
  const club = await open({ type: 'prepare', args: [false, 'balanced', undefined, false, 'Mia & Leo'], revisitClub: 0, ...LATE });
  expect(club.setup).toMatchObject({ wholeCourtV1: 1, manualServiceCareerV1: 6, clubRevisitV1: { club: 0 } });
  const ordinary = await open({ type: 'prepare', args: [false, 'balanced', undefined, false, 'Santi & Clara'], ...LATE });
  expect(ordinary.setup.wholeCourtV1).toBeUndefined();
  expect(ordinary.setup.manualServiceCareerV1).toBe(6);
  expect(validStaminaCareerSetup({ ...ordinary.setup, wholeCourtV1: 1 }, CONVERGENCE_SCALE)).toBe(false);
}, 60_000);

it('replays a league set prepared before the mark on its own court, and accepts no half of the mark', async () => {
  const { wholeCourtV1: _whole, manualServiceCareerV1: _hand, ...before } = (await league()).setup;
  expect(executionForSetup(before, CONVERGENCE_SCALE)).toBe(RACKET_D23_STAMINA_A633_TECHNIQUES_V2);
  const record = played(before).build();
  expect(record.kernelVersion).toBe(D23_VISION_RANKED_EVENT_KERNEL);
  expect(verifyLiveRecord(record).ok).toBe(true);
  expect(validStaminaCareerSetup({ ...before, manualServiceCareerV1: 6 }, CONVERGENCE_SCALE)).toBe(false);
  expect(verifyLiveRecord({ ...record, setup: { ...record.setup, wholeCourtV1: 1 } }).ok).toBe(false);
}, 60_000);

it.each(['national', 'world'] as const)('admits a %s cup pair', async tier => {
  const base = (await open({ type: 'prepare', args: [false, 'balanced', undefined, false, 'Santi & Clara'], ...LATE })).setup, id = String(save.delta.athlete.createdAtMs);
  const p = npcPopulation(id).filter(x => !x.authored).map(x => worldCourtProfile(id, x.id, 12)!).find(x => tier === 'world' ? x.rating >= 108 : x.rating >= 96 && x.rating < 108)!;
  const names = p.name.split(' & ');
  const setup = { ...base, wholeCourtV1: 1, rivalName: p.name, worldCourtV1: p, rankedCupEventV1: { format: `cup-${tier}-v1`, ordinal: 1, leg: 0, rivalId: p.pairId }, rivalStyleKind: worldCourtStyleKind(p), opponentPolicyV1: worldCourtPolicy(p),
    athletes: base.athletes.map((x, i) => i < 2 ? x : { ...x, name: names[i - 2]!, permanent: p.axes, effective: p.axes }) } as unknown as SportingSetup;
  expect(ordinaryCourtVenue(true, setup)).toBeDefined();
  const record = played(setup).build();
  expect(record.kernelVersion).toBe(D23_SPORTING_CHOICE_CAREER_KERNEL);
  expect(verifyLiveRecord(record).ok).toBe(true);
}, 60_000);

it('plays a title final on the whole court and settles it as a title', async () => {
  const early = (await careerAt(BASE_SEED, [3]))[0]!, a = new MemoryAuthority(); await a.adopt(CANDIDATE_SLOT, encodeCandidate(early));
  const c = newGame(a, 'rpg3', false, false, 2, true, true, true, true), born = early.delta.athlete.createdAtMs;
  expect((await c.writeSnapshot(await c.open(born), { type: 'prepare', args: [true, 'balanced', undefined, false] })).status).toBe('applied');
  const snap = await newGame(a, 'rpg3', false, false, 2, true, true, true, true).open(born), setup = preparedLiveSetup(snap.save.delta, snap.save.rpg)!;
  expect(setup).toMatchObject({ champion: true, wholeCourtV1: 1, manualServiceCareerV1: 6, staminaCareerV1: 1 });
  expect(setup.techniqueLoadoutV1).toBeDefined();
  // The screen follows the mark: the cues and settings of an ordinary set. Without it the old champion screen stays.
  expect(ordinaryCourtVenue(true, setup)).toEqual({ frontierIndex: setup.frontierIndex });
  expect(ordinaryCourtVenue(true, { ...setup, wholeCourtV1: undefined })).toBeUndefined();
  const r = played(setup), record = r.build();
  expect(record.kernelVersion).toBe(D23_SPORTING_CHOICE_CAREER_KERNEL);
  expect(verifyLiveRecord(record).ok).toBe(true);
  const stored = await c.writeSnapshot(snap, { type: 'checkpoint', checkpoint: r.checkpoint(), finished: record });
  expect(stored.status).toBe('applied');
  if (stored.status !== 'applied') return;
  expect((await c.settle(record, stored.snapshot.save.reservation!)).status).toBe('applied');
  const after = (await c.open(born)).save.delta;
  expect(after.matchSeq).toBe(early.delta.matchSeq + 1);
  expect(after.cleared).toBe(Number(record.outcome.winner === 'near'));
}, 60_000);

it('plays an Arena cup on the whole court with a pair in its own manner, and refuses a stranger as a champion', async () => {
  const styles = new Set<string>();
  for (const event of ['glass', 'overhead', 'precision'] as const) {
    const { setup } = await open({ type: 'prepare', args: [true, 'balanced', event, false], lateLive: true });
    expect(setup).toMatchObject({ champion: true, courtLawV1: 2, wholeCourtV1: 1, manualServiceCareerV1: 6 });
    styles.add(setup.opponentPolicyV1!.far.join());
    expect(verifyLiveRecord(played(setup).build()).ok).toBe(true);
    expect(validStaminaCareerSetup({ ...setup, rivalName: 'Mia & Leo' }, CONVERGENCE_SCALE)).toBe(false);
    expect(validStaminaCareerSetup({ ...setup, wholeCourtV1: undefined }, CONVERGENCE_SCALE)).toBe(false);
  }
  expect(styles.size).toBe(3);
}, 60_000);
