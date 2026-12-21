import { describe, expect, it } from 'vitest';
import {
  creditSet, creditTraining, developmentBlock, developmentBudget, developmentSessionsEarned, freshRpg,
  athleteLevel, earnedSp, LONG_ATHLETE_THRESHOLDS, nextAthleteXp, learnTechniqueV1, level, availableSp, permanentRank, toggleTechniqueV1, validDevelopment, type RpgState,
} from '../../lib/legacies/progression';
import { incExtension } from '../incrementalV02/extension';
import { createArchiveCareer } from '../v10g/sportFirst';
import { lockDeltaTactic, prepareDeltaMatch, settleDeltaMatch } from '../w19/deltaEngine';
import { MemoryAuthority } from '../liveSettlement/authority';
import { CandidateCareer, type CandidateAction } from '../liveSettlement/candidateCareer';
import { CANDIDATE_SLOT, decodeCandidate, encodeCandidate, wrapCandidate, type CandidateSave } from '../liveSettlement/candidateSave';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { preparedLiveSetup } from '../liveSettlement/deltaAdapter';
import { LiveMatchRecorder, verifyLiveRecord } from '../liveSettlement/record';
import { athleteDevelopmentEnabled } from './athleteDevelopmentFlag';
import { advancedGoal, developmentStatus, sessionsFor } from './development';
import { TECHNIQUE_PROFILE_V1, techniqueTierV1 } from './techniqueRegistryV1';

// Controlled fixtures: canonical deterministic settlement, never a saved player or evidence of enjoyment.
const ext = incExtension('phase2-200', 2);
const now = 1797000023000;
const sets = (n: number, base = freshRpg()) =>
  Array.from({ length: n }, (_, i) => i).reduce((r, i) => creditSet(r, { id: (i + 1).toString(16).padStart(14, '0'), won: true }), base);
const signed = (r: RpgState): RpgState => ({ ...r, techniqueProfileV1: TECHNIQUE_PROFILE_V1, techniqueOrdinaryMatch: r.earnedSets[0] });
const session = (r: RpgState, axis: 'power' | 'agility' | 'control', k: number) =>
  creditTraining(r, { id: `1797000023000:earth:${k}:${axis}`, axis, effort: 15 });

describe('Athlete Development: bounded, earned post-cap training', () => {
  it('opens only after the level cap, one session per 10 XP after it', () => {
    expect(developmentSessionsEarned(sets(13))).toBe(0);       // level 8 needs 160 XP (12 per won set)
    const cap = sets(14);
    expect(cap.xp).toBe(168);
    expect(developmentSessionsEarned(cap)).toBe(0);
    expect(developmentSessionsEarned(sets(16))).toBe(3);       // 192 XP: 32 after the cap
    expect(developmentBlock(sets(13), 'power', false)).toBe('cap');
    expect(developmentBlock(cap, 'power', false)).toBe('earn');
    expect(developmentBlock(sets(15), 'power', false)).toBeUndefined();
  });

  it('shares one budget of training ranks: 2 after the cap, 4 after the Crown, at most 2 per element', () => {
    expect(developmentBudget(false)).toBe(2);
    expect(developmentBudget(true)).toBe(4);
    let r = sets(40);
    for (let k = 1; k <= 6; k++) r = session(r, 'power', k);    // 90 effort: power +2
    expect(permanentRank(r, 'power')).toBe(2);
    expect(developmentBlock(r, 'power', true)).toBe('element');
    expect(developmentBlock(r, 'agility', false)).toBe('budget');
    expect(developmentBlock(r, 'agility', true)).toBeUndefined();
    for (let k = 7; k <= 12; k++) r = session(r, 'agility', k);
    expect(validDevelopment(r, true)).toBe(true);
    expect(validDevelopment(r, false)).toBe(false);
    expect(developmentBlock(r, 'control', true)).toBe('budget');
    expect(developmentStatus(r, true)).toMatchObject({ used: 4, budget: 4, claimed: 12 });
  });

  it('a stored state cannot claim more sessions than post-cap XP earned', () => {
    let r = sets(15);                                          // 180 XP: two sessions
    r = session(session(r, 'control', 1), 'control', 2);
    expect(validDevelopment(r, false)).toBe(true);
    expect(validDevelopment(session(r, 'control', 3), false)).toBe(false);
  });

  it('a developed Fire × Air champion can reach Overhead Finish 3/3 only after the Crown, and builds stay distinct', () => {
    let r = signed(sets(16));
    r = { ...r, ranks: { power: 2, agility: 2, control: 0, endurance: 0 } };
    r = learnTechniqueV1(r, 'overhead_finish');
    r = toggleTechniqueV1(r, 'overhead_finish');
    expect(techniqueTierV1('overhead_finish', a => permanentRank(r, a))).toBe(1);
    const before = advancedGoal(r, false)!;
    expect(before).toMatchObject({ id: 'overhead_finish', to: 3, ranks: 4, afterCrown: true });
    expect(before.sessions).toBe(12);
    expect(advancedGoal(r, true)).toMatchObject({ id: 'overhead_finish', to: 3, ranks: 4, afterCrown: false });
    let k = 0;
    for (const axis of ['power', 'agility'] as const) for (let i = 0; i < 6; i++) r = session(r, axis, ++k);
    expect(techniqueTierV1('overhead_finish', a => permanentRank(r, a))).toBe(3);
    expect(advancedGoal(r, true)).toBeUndefined();
    // The same budget cannot also deepen Control: specializations do not converge.
    expect(developmentBlock(r, 'control', true)).toBe('budget');
    expect(permanentRank(r, 'control')).toBe(0);
  });

  it('counts the existing element drill: 2 sessions to the first rank, 6 to the second', () => {
    const r = sets(20);
    expect(sessionsFor(r, 'power', 1)).toBe(2);
    expect(sessionsFor(r, 'power', 2)).toBe(6);
    expect(sessionsFor(r, 'power', 3)).toBe(Infinity);
  });

  it('is an exact loopback opt-in on top of the technique pilot', () => {
    const q = 'closedAlpha1=1&career8=1&world7=1&staminaCareer1=1&careerMastery1=1&techniqueMastery1=1&athleteDevelopment1=1';
    const on = (s: string, host = '127.0.0.1') => athleteDevelopmentEnabled('/playtest', host, new URLSearchParams(s));
    expect(on(q)).toBe(true);
    expect(on(q.replace('&techniqueMastery1=1', ''))).toBe(false);
    expect(on(q + '&elementTraining1=1')).toBe(false);
    expect(on(q + '&athleteDevelopment1=1')).toBe(false);
    expect(on(q, 'padel.example')).toBe(false);
  });
});

function stage(n: number): CandidateSave {
  const save = ext.prepareInitial!(wrapCandidate(createArchiveCareer(now, 'sport-stable')));
  let delta = save.delta, rpg = freshRpg();
  for (let i = 0; i < n; i++) {
    const wins = delta.wins;
    delta = settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(delta, false, 'balanced'), 'balanced'), 'balanced');
    rpg = creditSet(rpg, { id: (i + 1).toString(16).padStart(14, '0'), won: delta.wins > wins });
  }
  return ext.reconcile({ ...save, ...wrapCandidate(delta), rpg: { ...signed(rpg), athleteDevelopmentV1: 1 } });
}
async function local(save: CandidateSave, athleteDevelopment:boolean|2 = true) {
  const authority = new MemoryAuthority();
  await authority.adopt(CANDIDATE_SLOT, encodeCandidate(save));
  const game = new CandidateCareer(authority, true, true, ext, true, false, {
    integratedRpgV1: true, integratedDepthPilot: true, staminaCareer: true, crownMastery: true, techniqueMastery: true, athleteDevelopment,
  });
  return { game, authority, write: async (a: CandidateAction) => game.write(await game.open(), a) };
}
const decode = (raw: string, dev: boolean|2) => decodeCandidate(raw, true, true, false, Boolean(dev), false, false, false, false, true, dev);

describe('Athlete Development write authority', () => {
  it('accepts an earned session only in the opt-in profile and rejects tampered budgets', async () => {
    const at = stage(18);
    expect(at.delta.cleared).toBeLessThan(4);
    expect(developmentSessionsEarned(at.rpg!)).toBeGreaterThan(0);
    expect(decode(encodeCandidate(at), true)).not.toBeNull();
    const train = { type: 'train-element', axis: 'agility' } as const;
    const ordinary = { ...at, rpg: { ...at.rpg! } };
    delete ordinary.rpg.athleteDevelopmentV1;
    expect(await (await local(ordinary, false)).write(train)).toBe('rejected');
    expect(await (await local(at)).write(train)).toBe('applied');
    const over: CandidateSave = { ...at, rpg: { ...at.rpg!, effort: { ...at.rpg!.effort, power: 90, agility: 30 } } };
    expect(decode(encodeCandidate(over), true)).toBeNull();
    const unearned = { ...at, rpg: { ...at.rpg!, claimedTraining: Array.from({ length: 40 }, (_, i) => `${at.identity}:earth:${i + 2}:control`) } };
    expect(decode(encodeCandidate(unearned), true)).toBeNull();
  });
});

it('binds a fresh and progressed save to the exact Development profile without overwriting another profile', async () => {
  const stageSave = stage(0);
  const {game,authority} = await local(stageSave);
  const row = (await game.open()).row;
  expect(decode(row.payload,false)).toBeNull();
  const other = new CandidateCareer(authority,true,true,ext,true,false,{
    integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,techniqueMastery:true,
  });
  await expect(other.open()).rejects.toThrow('could not be verified');
  expect(await other.reset(row.rev)).toBe('rejected');
  expect(await other.recoverCorrupt()).toBe('rejected');
  expect(await authority.read(CANDIDATE_SLOT)).toEqual(row);
  expect(await game.reset(row.rev)).toBe('applied');
  expect((await game.open()).save.rpg).toHaveProperty('athleteDevelopmentV1',1);
  const ordinary = await other.writeSnapshot(await game.open(),{type:'train-earth'});
  expect(ordinary.status).toBe('rejected');
  const stripped = { ...stageSave, rpg: {...stageSave.rpg!} };
  delete stripped.rpg.athleteDevelopmentV1;
  expect(decode(encodeCandidate(stripped),true)).toBeNull();
});

it('restores a legitimately opened free drill and credits the same drill only once without adding SP', async () => {
  const at = stage(18);
  const {game,write} = await local(at);
  expect(await write({type:'train-element',axis:'agility'})).toBe('applied');
  const buying = (await game.open()).save;
  expect(buying.earth?.remaining).toBe(60_000);
  const malformed = {...buying, earth:{...buying.earth!,id:`${buying.identity}:earth:1:agility`},
    rpg:{...buying.rpg!,effort:{...buying.rpg!.effort,power:15*developmentSessionsEarned(buying.rpg!)},
      claimedTraining:Array.from({length:developmentSessionsEarned(buying.rpg!)},(_,i)=>`${buying.identity}:earth:${i+2}:power`)}};
  expect(decode(encodeCandidate(malformed),true)).toBeNull();
  const done = buying.delta.clockMs + 60_000;
  expect(await write({type:'advance',now:done})).toBe('applied');
  const next = (await game.open()).save;
  expect(next.earth).toBeUndefined();
  expect(next.rpg?.effort.agility).toBe(15);
  expect(next.rpg?.claimedTraining).toEqual([buying.earth?.id]);
  expect(next.rpg?.xp).toBe(at.rpg?.xp);
  expect(level(next.rpg!)).toBe(level(at.rpg!));
  expect(availableSp(next.rpg!)).toBe(availableSp(at.rpg!));
  await write({type:'advance',now:done+60_000});
  expect((await game.open()).save.rpg).toEqual(next.rpg);
});

it.each([true,2] as const)('keeps development profile %s frozen in a signed Live set', async (profile) => {
  const boundary=LONG_ATHLETE_THRESHOLDS[11];
  const before=profile===2?Array.from({length:7},(_,i)=>stage(15+i)).find(s=>s.rpg!.xp<boundary&&s.rpg!.xp+10>=boundary)!:stage(0);
  expect(before).toBeDefined();
  const {game,authority,write}=await local({...before,rpg:{...before.rpg!,athleteDevelopmentV1:profile===2?2:1}},profile);
  expect(await write({type:'prepare',args:[false,'balanced']})).toBe('applied');
  const reserved=await game.open();
  expect(await write({type:'train-element',axis:'control'})).toBe('rejected');
  const setup=preparedLiveSetup(reserved.save.delta,reserved.save.rpg)!;
  const rec=new LiveMatchRecorder(setup,CONVERGENCE_SCALE);
  while(!rec.finished){
    const point=rec.newPoint();
    while(!point.result&&rec.withinBudget(point))point.step(null);
    rec.complete(point);
  }
  const record=rec.build();
  expect(verifyLiveRecord(record).ok).toBe(true);
  expect(await write({type:'checkpoint',checkpoint:rec.checkpoint(),finished:record})).toBe('applied');
  const other=new CandidateCareer(authority,true,true,ext,true,false,{
    integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,techniqueMastery:true,
  });
  expect((await other.settle(record,reserved.save.reservation!)).status).not.toBe('applied');
  expect(await game.settle(record,reserved.save.reservation!)).toMatchObject({status:'applied'});
  expect(await game.settle(record,reserved.save.reservation!)).toMatchObject({status:'duplicate'});
  const after=(await game.open()).save;
  if(after.result?.source!=='live')throw Error('missing signed result');
  expect(after.result.preparationRpg?.athleteDevelopmentV1).toBe(profile===2?2:1);
  if(profile===2){
    expect(earnedSp(after.rpg!)-earnedSp(before.rpg!)).toBe(1);
    expect(decode(encodeCandidate(after),true)).toBeNull();
  }
  const prep={...after.result.preparationRpg!};
  delete prep.athleteDevelopmentV1;
  expect(decode(encodeCandidate({...after,result:{...after.result,preparationRpg:prep}}),profile)).toBeNull();
});

it('long progression preserves early thresholds and gives one shared point only at a milestone', () => {
  const start:RpgState={...freshRpg(),athleteDevelopmentV1:2};
  const r=Array.from({length:100},(_,i)=>i).reduce((s,i)=>creditSet(s,{id:`legal-credit:${i}`,won:false}),start);
  expect(level(r)).toBe(8);
  expect(athleteLevel(r)).toBeGreaterThan(45);
  expect(earnedSp(r)).toBe(11);
  const atFirst=LONG_ATHLETE_THRESHOLDS[11];
  for(const xp of [0,10,95,159,160]) {
    expect(athleteLevel({...r,xp})).toBe(level({...r,xp}));
    expect(earnedSp({...r,xp})).toBe(level({...r,xp}));
  }
  expect(earnedSp({...r,xp:atFirst-1})).toBe(8);
  expect(earnedSp({...r,xp:atFirst})).toBe(9);
  expect(earnedSp({...r,xp:atFirst+1})).toBe(9);
  expect(nextAthleteXp({...r,xp:160})).toBeGreaterThan(160);
  const early=LONG_ATHLETE_THRESHOLDS[19]-LONG_ATHLETE_THRESHOLDS[18];
  const mid=LONG_ATHLETE_THRESHOLDS[49]-LONG_ATHLETE_THRESHOLDS[48];
  const late=LONG_ATHLETE_THRESHOLDS[99]-LONG_ATHLETE_THRESHOLDS[98];
  expect(early).toBeLessThan(mid);
  expect(mid).toBeLessThan(late);
});

it('accepts a milestone-funded permanent investment in the marked profile only', async () => {
  const staged=stage(21);
  const save={...staged,rpg:{...staged.rpg!,athleteDevelopmentV1:2 as const,ranks:{...staged.rpg!.ranks,control:8}}};
  expect(earnedSp(save.rpg)).toBe(9);
  expect(decode(encodeCandidate(save),true)).toBeNull();
  expect(decode(encodeCandidate(save),false)).toBeNull();
  const {game,write}=await local(save,2);
  expect(await write({type:'allocate',axis:'agility'})).toBe('applied');
  const invested=(await game.open()).save.rpg!;
  expect(invested.ranks).toMatchObject({control:8,agility:1});
  expect(availableSp(invested)).toBe(0);
  expect(await write({type:'allocate',axis:'agility'})).toBe('rejected');
});
