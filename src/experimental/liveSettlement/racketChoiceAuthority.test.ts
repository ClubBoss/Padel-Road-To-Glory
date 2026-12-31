import { describe, expect, it } from 'vitest';
import { computeChecksum } from '../../adapters/storage/saveStorage';
import { BASE_RACKET_V1, CONTROL_RACKET_V1 } from '../bplus/racketChoiceV1';
import { effectiveAxes, settleDeltaMatch } from '../w19/deltaEngine';
import { incExtension } from '../incrementalV02/extension';
import { PracticePoint, RACKET_CONVERGENCE_V1 } from '../livePractice/simulation';
import { CONVERGENCE_SCALE, setupBuilds } from '../livePractice/sportingSetup';
import { MemoryAuthority } from './authority';
import { CandidateCareer } from './candidateCareer';
import { CANDIDATE_SLOT, decodeCandidate, encodeCandidate } from './candidateSave';
import { preparedLiveSetup } from './deltaAdapter';
import { playLiveSet } from './driver';
import { checkpointScale } from './finishCareer';
import { restoreCheckpoint } from './isolation';
import { LiveMatchRecorder, setupDigestOf, verifyLiveRecord } from './record';

// Fixed engineering-only MemoryAuthority, distinct from any saved career.
const now = 1797000023000;
const extension = incExtension('phase2-200',2);
const game = (store:MemoryAuthority, flag=true) =>
  new CandidateCareer(store,true,true,extension,true,false,{racketChoiceV1:flag});
const unpack = (raw:string) => JSON.parse(JSON.parse(raw).payload);
const sealed = (data:unknown) => {
  const payload = JSON.stringify(data);
  return JSON.stringify({payload,checksum:computeChecksum(payload)});
};
async function prepare(g:CandidateCareer) {
  expect(await g.write(await g.open(now),{type:'prepare',args:[false,'balanced'],courtSideV1:'right'})).toBe('applied');
  return g.open(now);
}
async function first(g:CandidateCareer) {
  const before = await prepare(g);
  const setup = preparedLiveSetup(before.save.delta,before.save.rpg)!;
  const record = playLiveSet(setup,CONVERGENCE_SCALE,'idle');
  expect(record.outcome.winner).toBe('near');
  expect(await g.settle(record,before.save.reservation!)).toMatchObject({status:'applied'});
  return {after:await g.open(now),record};
}

describe('one-for-one earned alternative racket authority', () => {
  it('uses the same legitimate earned drop in both routes, with no retrospective offer on warm reopen', async () => {
    const store = new MemoryAuthority();
    const legacy = await first(game(store,false));
    const old = legacy.after.save.delta.archive!;
    expect(old.owned).toEqual([BASE_RACKET_V1]);
    expect(old.cases).toMatchObject([{kind:'earned',tier:1,seq:1,draws:[{id:BASE_RACKET_V1,duplicate:false}]}]);
    expect(old.racketChoiceV1).toBeUndefined();
    expect((await game(store).open(now)).row.payload).toEqual(legacy.after.row.payload);

    const scoped = await first(game(new MemoryAuthority()));
    const {racketChoiceV1:offer,...withoutOffer} = scoped.after.save.delta.archive!;
    expect(withoutOffer).toEqual(old);
    expect(scoped.record).toEqual(legacy.record);
    expect(offer).toEqual({version:1,caseIndex:0,seq:1,matchId:legacy.record.matchId});
    expect(scoped.after.save.delta.athlete.economy).toEqual(legacy.after.save.delta.athlete.economy);
    expect(scoped.after.save.rpg).toEqual(legacy.after.save.rpg);
  });

  it('commits one permanent choice through CAS and snapshots the equal-budget equipment into resumed verified Live only', async () => {
    const store = new MemoryAuthority();
    const g = game(store);
    const {after,record:oldRecord} = await first(g);
    const a = after.save.delta.archive!;
    const reviewed = a.racketChoiceV1!;
    const action = {type:'choose-racket-v1' as const,reviewed,revision:a.revision,model:CONTROL_RACKET_V1};
    expect(await game(store,false).write(after,action)).toBe('rejected');
    const races = await Promise.all([
      g.write(after,action),
      g.write(after,action),
    ]);
    expect(races.sort()).toEqual(['applied','stale']);
    const chosen = await g.open(now);
    expect(chosen.save.delta.archive?.racketChoiceV1?.selected).toBe(CONTROL_RACKET_V1);
    expect(chosen.save.delta.archive?.owned).toEqual([BASE_RACKET_V1]);
    expect(chosen.save.delta.archive?.equipped).toEqual(a.equipped);
    expect(chosen.save.delta.archive?.ppHalf).toBe(a.ppHalf);
    expect(chosen.save.delta.archive?.cases).toEqual(a.cases);
    expect(chosen.save.result).toEqual(after.save.result);
    expect(await g.write(chosen,{...action,model:BASE_RACKET_V1,revision:chosen.save.delta.archive!.revision})).toBe('rejected');
    expect(decodeCandidate(encodeCandidate(chosen.save))).toEqual(chosen.save);
    expect(await g.write(chosen,{type:'equip',model:BASE_RACKET_V1})).toBe('applied');

    const staged = await prepare(g);
    const delta = staged.save.delta, archive = delta.archive!;
    const rpg = staged.save.rpg!;
    const {racketChoiceV1:_choice,...normalArchive} = archive;
    const control = preparedLiveSetup(delta,rpg)!;
    const standard = preparedLiveSetup({...delta,archive:normalArchive},rpg)!;
    const base = standard.athletes[0].effective, alt = control.athletes[0].effective;
    expect([alt.power-base.power,alt.agility-base.agility,alt.control-base.control].map(value=>Math.round(value*100))).toEqual([-20,0,20]);
    expect(control.racketVariantV1).toBe(CONTROL_RACKET_V1);
    expect(setupDigestOf(control,CONVERGENCE_SCALE)).not.toBe(setupDigestOf(standard,CONVERGENCE_SCALE));
    expect(control.athletes[0].permanent).toEqual(standard.athletes[0].permanent);
    expect(control.athletes.slice(1)).toEqual(standard.athletes.slice(1));
    expect(effectiveAxes(delta)).toEqual(effectiveAxes({...delta,archive:normalArchive}));
    const quick = settleDeltaMatch(delta,'balanced'), baseQuick = settleDeltaMatch({...delta,archive:normalArchive},'balanced');
    expect(quick.last).toEqual(baseQuick.last);
    expect(quick.athlete.economy).toEqual(baseQuick.athlete.economy);
    expect(quick.archive?.cases).toEqual(baseQuick.archive?.cases);
    expect(setupBuilds(control,CONVERGENCE_SCALE).alex).not.toEqual(setupBuilds(standard,CONVERGENCE_SCALE).alex);
    // Detached same-feed sporting effect, independent of the saved set and with
    // exactly one changed equipment distribution. No win or advantage claim.
    const feed = (s:typeof control) => {
      const point = new PracticePoint('coverage',16,s.styles,setupBuilds(s,CONVERGENCE_SCALE),
        'near',undefined,RACKET_CONVERGENCE_V1);
      for(let j=0;j<1200 && !point.result;j++) point.step(null);
      const i = point.events.findIndex(e=>e.kind==='stroke' && e.actor==='alex');
      const hit = point.events[i];
      const rebound = point.events.slice(i+1).find(event=>event.kind==='surface' || event.kind==='stroke');
      return {hit,rebound};
    };
    const ordinaryFlight = feed(standard), controlFlight = feed(control);
    expect(ordinaryFlight.hit).toMatchObject({kind:'stroke',actor:'alex',action:'lob'});
    expect(controlFlight.hit).toMatchObject({kind:'stroke',actor:'alex',action:'lob'});
    expect(ordinaryFlight.rebound).toMatchObject({kind:'stroke',actor:'mia'});
    expect(controlFlight.rebound).toMatchObject({kind:'stroke',actor:'mia'});
    expect(controlFlight.rebound).not.toEqual(ordinaryFlight.rebound);


    expect(preparedLiveSetup({...delta,trialPartner:'partner_mateo'},rpg)?.racketVariantV1).toBeUndefined();
    expect(preparedLiveSetup({...delta,draft:{...delta.draft!,champion:true}},rpg)?.racketVariantV1).toBeUndefined();
    expect(preparedLiveSetup({...delta,draft:{...delta.draft!,archiveLoadout:{}}},rpg)?.racketVariantV1).toBeUndefined();

    const rec = new LiveMatchRecorder(control,CONVERGENCE_SCALE);
    const advance = () => {
      const point=rec.newPoint();
      while (!point.result && rec.withinBudget(point)) point.step(null);
      rec.complete(point);
    };
    advance();
    expect(await g.write(staged,{type:'checkpoint',checkpoint:rec.checkpoint()})).toBe('applied');
    const resumed = await game(store,false).open(now);
    const cp = resumed.save.interrupted!.checkpoint;
    expect(checkpointScale(control,cp)).toBe(CONVERGENCE_SCALE);
    expect(checkpointScale(standard,cp)).toBeUndefined();
    const badRaw=unpack(resumed.row.payload);
    badRaw.interrupted.checkpoint.setupDigest='unmatched';
    expect(decodeCandidate(sealed(badRaw))).toBeNull();
    // Even a genuine digest from the other racket configuration cannot bind
    // this protected preparation. The original exact checkpoint stays readable.
    const otherRacketRaw=unpack(resumed.row.payload);
    otherRacketRaw.interrupted.checkpoint.setupDigest=setupDigestOf(standard,CONVERGENCE_SCALE);
    expect(decodeCandidate(sealed(otherRacketRaw))).toBeNull();
    expect(decodeCandidate(resumed.row.payload)?.interrupted?.checkpoint).toEqual(cp);
    expect(restoreCheckpoint(cp,control,CONVERGENCE_SCALE)?.checkpoint()).toEqual(cp);
    while (!rec.finished) advance();
    const final = rec.build();
    expect(verifyLiveRecord(final)).toMatchObject({ok:true});
    expect(verifyLiveRecord({...final,setup:{...final.setup,racketVariantV1:null}})).toMatchObject({ok:false,reason:'unsupported_version'});
    expect(verifyLiveRecord(oldRecord)).toMatchObject({ok:true});
    expect(await g.settle(final,staged.save.reservation!)).toMatchObject({status:'orphaned'});
    expect(await g.write(resumed,{type:'checkpoint',checkpoint:rec.checkpoint(),finished:final})).toBe('applied');
    expect(await g.settle(final,staged.save.reservation!)).toMatchObject({status:'applied'});
    expect(await g.settle(final,staged.save.reservation!)).toMatchObject({status:'duplicate',applied:true});
    const warm = await g.open(now);
    expect(warm.save.result).toMatchObject({source:'live',record:{setup:{racketVariantV1:CONTROL_RACKET_V1}}});
    expect(encodeCandidate(warm.save)).toBe(warm.row.payload);
    expect(warm.save.delta.archive?.racketChoiceV1?.selected).toBe(CONTROL_RACKET_V1);
  });

  it('keeps malformed future choice data instead of resetting the saved career', async () => {
    const store = new MemoryAuthority(), g = game(store);
    const {after} = await first(g);
    const raw = unpack(after.row.payload), delta = unpack(raw.delta);
    delta.archive.racketChoiceV1.version = 2;
    raw.delta = sealed(delta);
    const corrupt = sealed(raw);
    expect(decodeCandidate(corrupt)).toBeNull();
    expect(await store.commit(CANDIDATE_SLOT,after.row.rev,corrupt)).toMatchObject({ok:true});
    expect(await g.reset(after.row.rev+1,now)).toBe('rejected');
    expect(await g.recoverCorrupt(now)).toBe('rejected');
    expect((await store.read(CANDIDATE_SLOT))?.payload).toBe(corrupt);
  });
});
