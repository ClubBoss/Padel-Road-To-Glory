import { expect,it } from 'vitest';
import {creditSet,freshRpg} from '../../lib/legacies/progression';
import { createArchiveCareer } from '../v10g/sportFirst';
import {canPlayChampion,lockDeltaTactic,prepareDeltaMatch,settleDeltaMatch} from '../w19/deltaEngine';
import {CROWN_SERIES_RIVALS} from '../livingWorld7/postCrownSeries';
import {incExtension} from '../incrementalV02/extension';
import {CandidateCareer} from './candidateCareer';
import {CANDIDATE_SLOT,decodeCandidate,encodeCandidate,wrapCandidate, type CandidateSave} from './candidateSave';
import {MemoryAuthority} from './authority';

// Speed controlled test data with high attributes; actual legal deterministic
// settlements create the history. Not an earned player save or field witness.
function crownFixture() {
  const ext=incExtension('phase2-200',2);
  const base=wrapCandidate(createArchiveCareer(1796800400000,'sport-stable'));
  const start=(ext.prepareInitial?.(base) ?? base).delta;
  let delta={...start,athlete:{...start.athlete,axes:{...start.athlete.axes,power:23,agility:24,control:25}}};
  let rpg=freshRpg();
  for(let i=0;i<24 && delta.cleared<4;i++){
    const next=settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(delta,canPlayChampion(delta),'balanced'),'balanced'),'balanced');
    rpg=creditSet(rpg,{id:'quick:'+next.matchSeq,won:next.wins>delta.wins});
    delta=next;
  }
  expect(delta.cleared).toBe(4);
  const save=ext.reconcile({...wrapCandidate(delta),rpg});
  expect(decodeCandidate(encodeCandidate(save))).not.toBeNull();
  return {save,ext};
}

it('ordinary Quick and an opted-in round share exact settlement, RPG, archive and V2 ledger effects',async()=>{
  const {save,ext}=crownFixture();
  const setup=async(allowed:boolean)=>{
    const a=new MemoryAuthority();
    await a.adopt(CANDIDATE_SLOT,encodeCandidate(save));
    return {a,c:new CandidateCareer(a,true,true,ext,true,false,{crownSeries:allowed})};
  };
  const series=await setup(true), normal=await setup(false);
  const [rival,next]=CROWN_SERIES_RIVALS;
  const assertClean=(s:CandidateSave)=>{const {crownSeries:_series,...unchanged}=s; return unchanged;};
  const start=await series.c.writeSnapshot(await series.c.open(),{type:'crown-series-start',first:rival!});
  expect(start.status).toBe('applied');
  if (start.status!=='applied') return;
  const id=start.snapshot.save.crownSeries!.active!.id;
  expect(assertClean(start.snapshot.save)).toEqual(assertClean(save));
  expect(await normal.c.write(await normal.c.open(),{type:'crown-series-start',first:rival!})).toBe('rejected');
  const action={type:'crown-series-round' as const,id,rival:rival!,plan:'balanced' as const};
  const settled=await series.c.writeSnapshot(start.snapshot,action);
  expect(settled.status).toBe('applied');
  if (settled.status!=='applied') return;
  expect(await normal.c.write(await normal.c.open(),{type:'prepare',args:[false,'balanced',undefined,false,rival]})).toBe('applied');
  expect(await normal.c.write(await normal.c.open(),{type:'canonical'})).toBe('applied');
  const ordinary=(await normal.c.open()).save;
  expect(assertClean(settled.snapshot.save)).toEqual(ordinary);
  expect(await normal.a.claim(save.identity+':delta:'+(save.delta.matchSeq+1))).toBeUndefined();
  expect(await series.a.claim(save.identity+':delta:'+(save.delta.matchSeq+1))).toBeUndefined();
  expect(await series.c.write(start.snapshot,action)).toBe('stale');
  const restarted=new CandidateCareer(series.a,true,true,ext,true,false,{crownSeries:true});
  const reopened=await restarted.open();
  expect(reopened.save.crownSeries?.active?.rounds).toHaveLength(1);
  expect(await restarted.write(reopened,action)).toBe('rejected');
  expect(await restarted.write(reopened,{...action,rival:next!})).toBe('applied');
  const done=(await restarted.open()).save;
  expect(done.crownSeries?.active).toBeUndefined();
  expect(done.crownSeries?.latest?.rounds.map(r=>r.rival)).toEqual([rival,next]);
  expect(done.delta.titles).toBe(save.delta.titles);
  expect(done.delta.arenaMedals).toEqual(save.delta.arenaMedals);
  expect(done.delta.tour).toEqual(save.delta.tour);
});
