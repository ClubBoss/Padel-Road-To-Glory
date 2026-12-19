import { writeFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { creditSet, freshRpg, level } from '../../lib/legacies/progression';
import { incExtension } from '../incrementalV02/extension';
import { legalDisciplinePoint } from '../livingWorld7/crownDisciplines';
import { advanceCrownMastery } from '../livingWorld7/crownMastery';
import { CROWN_SERIES_RIVALS } from '../livingWorld7/postCrownSeries';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { createArchiveCareer } from '../v10g/sportFirst';
import { canPlayChampion, lockDeltaTactic, prepareDeltaMatch, settleDeltaMatch } from '../w19/deltaEngine';
import { MemoryAuthority } from './authority';
import { CandidateCareer } from './candidateCareer';
import { CANDIDATE_SLOT, decodeCandidate, encodeCandidate, wrapCandidate, type CandidateSave } from './candidateSave';
import { preparedLiveSetup } from './deltaAdapter';
import { LiveMatchRecorder, verifyLiveRecord } from './record';
import type { MatchPlan } from '../../core/match/rallyTrace';

const ext = incExtension('phase2-200', 2);
const [bruno,santi] = CROWN_SERIES_RIVALS as [string,string];

// Same ordinary engine-earned title witness as postCrownOrdinaryLive.test.ts.
// Test-only strong initial stats shorten the lead-in, not a player save.
const fresh = ext.prepareInitial!({...wrapCandidate(createArchiveCareer(1796800400000,'sport-stable')),rpg:freshRpg()});
function earnedFourthTitle(): CandidateSave {
  let delta = { ...fresh.delta, athlete: { ...fresh.delta.athlete, axes: { power:30, agility:30, control:30 } } };
  let rpg = fresh.rpg!;
  for (let i=0; i<24 && delta.cleared<4; i++) {
    const next=settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(delta,canPlayChampion(delta),'balanced'),'balanced'),'balanced');
    rpg=creditSet(rpg,{id:'quick:'+next.matchSeq,won:next.wins>delta.wins});
    delta=next;
  }
  expect(delta.cleared).toBe(4);
  return ext.reconcile({...wrapCandidate(delta),rpg});
}
const fixture=earnedFourthTitle();

async function open(save:CandidateSave, crownMastery=true, authority=new MemoryAuthority()) {
  await authority.adopt(CANDIDATE_SLOT,encodeCandidate(save));
  return new CandidateCareer(authority,true,true,ext,true,false,{
    integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery,
  });
}

async function live(c: CandidateCareer, rival:string, plan:MatchPlan, side:'left'|'right') {
  const previous=await c.open();
  expect(await c.write(previous,{type:'prepare',args:[false,plan,undefined,false,rival],postCrownLive:true,courtSideV1:side})).toBe('applied');
  const prepared=await c.open();
  expect(await c.write(prepared,{type:'canonical'})).toBe('rejected');
  const s=preparedLiveSetup(prepared.save.delta,prepared.save.rpg)!;
  expect(s).toMatchObject({rivalName:rival,champion:false,staminaCareerV1:1,courtSideV1:side});
  const rec=new LiveMatchRecorder(s,CONVERGENCE_SCALE);
  while(!rec.finished) {
    const point=rec.newPoint();
    while(!point.result && rec.withinBudget(point)) point.step(null);
    rec.complete(point);
  }
  const record=rec.build();
  expect(verifyLiveRecord(record)).toMatchObject({ok:true});
  expect(await c.write(prepared,{type:'checkpoint',checkpoint:rec.checkpoint(),finished:record})).toBe('applied');
  expect(await c.settle(record,prepared.save.reservation!)).toMatchObject({status:'applied'});
  expect(await c.settle(record,prepared.save.reservation!)).toMatchObject({status:'duplicate',applied:true});
  const finished=await c.open();
  return {finished,record};
}

it('requires the isolated full profile and lawful post-title access; enrollment does not change any existing records', async () => {
  const early = await open(fresh);
  expect(await early.write(await early.open(),{type:'crown-mastery-start'})).toBe('rejected');
  const control=await open(fixture,false);
  expect(await control.write(await control.open(),{type:'crown-mastery-start'})).toBe('rejected');
  const c=await open(fixture);
  const before=await c.open();
  expect(await c.write(before,{type:'crown-mastery-start'})).toBe('applied');
  const after=await c.open();
  const {crownMastery,...rest}=after.save;
  expect(rest).toEqual(before.save);
  expect(crownMastery).toEqual({version:1,career:before.save.identity,startedAfter:before.save.delta.matchSeq,rounds:[]});
  expect(decodeCandidate(after.row.payload,true)).toBeNull();
  expect(await c.write(after,{type:'crown-mastery-start'})).toBe('rejected');
  expect(await c.write(after,{type:'prepare',args:[true,'balanced'],postCrownLive:true})).toBe('rejected');
});

it('credits only distinct verified Live wins with contrasting opening plans and preserves settlement across reopen', async () => {
  const c=await open(fixture);
  expect(await c.write(await c.open(),{type:'crown-mastery-start'})).toBe('applied');
  const first=await live(c,bruno,'patient_defense','left');
  expect(first.record.outcome.winner).toBe('near');
  expect(first.record.setup.playerSide).toBe('right'); // different from the explicit receiving-side override
  expect(first.finished.save.crownMastery?.rounds).toEqual([
    {rival:bruno,matchId:first.record.matchId,seq:first.record.setup.seq,plan:'patient_defense',side:'left',angle:0,rush:0},
  ]);
  const authority = new MemoryAuthority();
  const reopened=await open(first.finished.save,true,authority);
  const second=await live(reopened,santi,'net_pressure','right');
  expect(second.record.outcome.winner).toBe('near');
  expect(second.finished.save.crownMastery?.rounds.map(g=>[g.rival,g.plan,g.side])).toEqual([
    [bruno,'patient_defense','left'],[santi,'net_pressure','right'],
  ]);
  expect(second.finished.save.rpg?.earnedSets.slice(-2)).toEqual([first.record.matchId,second.record.matchId]);
  expect([fixture.rpg!.xp,first.finished.save.rpg!.xp,second.finished.save.rpg!.xp]).toEqual([144,156,168]);
  expect([level(fixture.rpg!),level(second.finished.save.rpg!)]).toEqual([7,8]); // existing cap, not a new tier
  expect(second.finished.save.delta.titles).toBe(fixture.delta.titles);
  expect(second.finished.save.delta.arenaMedals).toEqual(fixture.delta.arenaMedals);
  expect(second.finished.save.delta.tour).toEqual(fixture.delta.tour);
  expect(encodeCandidate(second.finished.save)).toBe(second.finished.row.payload);
  // A repeated opening plan can still win its ordinary match but cannot add the other playbook row.
  const original=second.finished.save.crownMastery!;
  const samePlan={...original,rounds:[{...original.rounds[0]!,plan:'net_pressure' as const}]};
  expect(advanceCrownMastery({...second.finished.save,crownMastery:samePlan},second.record)).toBe(samePlan);
  const tampered=structuredClone(second.finished.save);
  const book=tampered.crownMastery!;
  const fake={...tampered,crownMastery:{...book,rounds:[book.rounds[0]!,{...book.rounds[1]!,plan:'balanced' as const}]}};
  expect(decodeCandidate(encodeCandidate(fake),true,true)).toBeNull();

  // Continue the same bounded engineered career at the existing cap. Use its
  // eight already earned points through public CandidateCareer writes only.
  expect(await reopened.write(await reopened.open(),{type:'apply-live-specialization',technique:'angle'})).toBe('rejected');
  for (let i=0; i<3; i++) for (const axis of ['control','agility'] as const)
    expect(await reopened.write(await reopened.open(),{type:'allocate',axis})).toBe('applied');
  for (const type of ['learn-angle','learn-net-rush','toggle-angle','toggle-net-rush'] as const)
    expect(await reopened.write(await reopened.open(),{type})).toBe('applied');
  const before=await reopened.open();
  expect(before.save.crownMastery?.disciplines).toBeUndefined();
  const played=await live(reopened,santi,'net_pressure','left');
  const verified=verifyLiveRecord(played.record);
  if (!verified.ok) throw new Error('proof record invalid');
  const airPoint=legalDisciplinePoint(verified.points,'rush');
  expect(airPoint).toBe(20);
  expect(legalDisciplinePoint(verified.points,'angle')).toBeUndefined();
  const after=await reopened.open();
  if (process.env.PADEL_CROWN_DISCIPLINE_EVIDENCE) {
    writeFileSync(process.env.PADEL_CROWN_DISCIPLINE_EVIDENCE,JSON.stringify({
      scope:'engine-authored disposable four-title carrier; no owner save, human/device evidence, or distribution',
      before:before.row,after:after.row,record:played.record,claim:await authority.claim(played.record.slot),
    }));
  }
  expect(after.save.crownMastery?.disciplines).toEqual([{
    technique:'rush',rival:santi,matchId:played.record.matchId,seq:played.record.setup.seq,plan:'net_pressure',
    side:'left',tier:2,point:20,
  }]);
  expect(after.save.rpg!.xp).toBe(168 + (played.record.outcome.winner==='near' ? 12 : 10));
  expect(after.save.delta.titles).toBe(before.save.delta.titles);
  expect(after.save.delta.arenaMedals).toEqual(before.save.delta.arenaMedals);
  expect(encodeCandidate(after.save)).toBe(after.row.payload);
  expect(await reopened.write(after,{type:'apply-live-specialization',technique:'angle'})).toBe('rejected');
  expect(await reopened.write(after,{type:'apply-live-specialization',technique:'rush'})).toBe('applied');
  const air=await reopened.open();
  expect(air.save.rpg).toMatchObject({learnedAngle:true,learnedNetRush:true,activeNetRush:true,activeAngle:false});
  expect(air.save.rpg?.ranks).toEqual(before.save.rpg?.ranks);
  expect(air.save.rpg?.earnedSets).toEqual(after.save.rpg?.earnedSets);
  expect(air.save.delta).toEqual(after.save.delta);
  // Reuse this already verified Air II witness; no separate match is needed to
  // prove that durable readiness can restore an explicit recipe after a reopen.
  const airRecipe = (current: typeof air, technique: 'none'|'rush') => ({
    type:'apply-live-match-recipe' as const, rival:santi, career:current.save.identity,
    seq:current.save.delta.matchSeq, archiveRevision:current.save.delta.archive!.revision,
    recipe:{kit:current.save.delta.archive!.equipped, plan:'net_pressure' as const, side:'left' as const, technique},
  });
  expect(await reopened.write(air,airRecipe(air,'none'))).toBe('applied');
  const quiet=await reopened.open();
  expect(quiet.save.rpg?.activeNetRush).toBeUndefined();
  const afterReload=await open(quiet.save);
  const saved=await afterReload.open();
  expect(await afterReload.write(saved,airRecipe(saved,'rush'))).toBe('applied');
  const recollected=await afterReload.open();
  expect(recollected.save.rpg).toEqual(air.save.rpg);
  expect(recollected.save.delta).toEqual(air.save.delta);
  expect(recollected.save.result).toEqual(air.save.result);
  expect(recollected.save.crownMastery).toEqual(air.save.crownMastery);
  expect(await reopened.write(air,{type:'prepare',postCrownLive:true,args:[false,'net_pressure',undefined,false,santi]})).toBe('stale');
  expect(await afterReload.write(recollected,{type:'prepare',postCrownLive:true,args:[false,'net_pressure',undefined,false,santi]})).toBe('applied');
  const draft=await afterReload.open();
  expect(await afterReload.write(draft,{type:'apply-live-specialization',technique:'rush'})).toBe('rejected');
  expect(preparedLiveSetup(draft.save.delta,draft.save.rpg)?.progression).toMatchObject({angle:false,tendency:'net_attacker',mastery:{rush:2}});
  const wrongMatch={...after.save,crownMastery:{...after.save.crownMastery!,
    disciplines:[{...after.save.crownMastery!.disciplines![0]!,matchId:before.save.rpg!.earnedSets.at(-1)!}]}};
  expect(decodeCandidate(encodeCandidate(wrongMatch),true,true)).toBeNull();

});

it('keeps ordinary Quick at its old authority and never treats it as mastery', async () => {
  const c=await open(fixture);
  expect(await c.write(await c.open(),{type:'crown-mastery-start'})).toBe('applied');
  expect(await c.write(await c.open(),{type:'prepare',args:[false,'patient_defense',undefined,false,bruno]})).toBe('applied');
  expect(await c.write(await c.open(),{type:'canonical'})).toBe('applied');
  const quick=await c.open();
  expect(quick.save.crownMastery?.rounds).toEqual([]);
  expect(quick.save.result?.source).toBe('canonical');
  expect(quick.save.delta.matchSeq).toBe(fixture.delta.matchSeq+1);
});

it('quarantines the isolated book from the M5 reset and recovery paths', async () => {
  const c=await open(fixture);
  expect(await c.write(await c.open(),{type:'crown-mastery-start'})).toBe('applied');
  const marked=await c.open();
  const authority = new MemoryAuthority();
  const row = await authority.adopt(CANDIDATE_SLOT,marked.row.payload);
  const control = new CandidateCareer(authority,true,true,ext,true,false,{
    integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,
  });
  await expect(control.open()).rejects.toThrow('could not be verified');
  expect(await control.reset(row.rev)).toBe('rejected');
  expect(await control.recoverCorrupt()).toBe('rejected');
  expect(await authority.read(CANDIDATE_SLOT)).toEqual(row);
  expect(await c.reset(marked.row.rev)).toBe('applied');
  expect((await c.open()).save.crownMastery).toBeUndefined();
});
