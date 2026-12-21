import { describe,expect,it } from 'vitest';
import { availableSp,creditSet,freshRpg,netRushAccess,permanentRank } from '../../lib/legacies/progression';
import { incExtension } from '../incrementalV02/extension';
import { afterAdvance,configOf,investedCents,type IncState } from '../incrementalV02/state';
import { createArchiveCareer } from '../v10g/sportFirst';
import { lockDeltaTactic,prepareDeltaMatch,settleDeltaMatch } from '../w19/deltaEngine';
import { MemoryAuthority } from './authority';
import { CandidateCareer,type CandidateAction } from './candidateCareer';
import { CANDIDATE_SLOT,decodeCandidate,encodeCandidate,wrapCandidate,type CandidateSave } from './candidateSave';
import { preparedLiveSetup } from './deltaAdapter';

const options={integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true} as const;
const extension=incExtension('phase2-200',2);
const now=1797000023000;
// Small deterministic authority fixture assembled with the existing canonical settlement;
// not a saved real player or evidence of match enjoyment/acceptance; no physical sets are replayed.
function stage(sets:number) {
  let save=extension.prepareInitial!(wrapCandidate(createArchiveCareer(now,'sport-stable')));
  let rpg=freshRpg();
  let delta=save.delta;
  for(let i=0;i<sets;i++){
    const wins=delta.wins;
    delta=settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(delta,false,'balanced'),'balanced'),'balanced');
    rpg=creditSet(rpg,{id:'fixture-set-'+(i+1),won:delta.wins>wins});
  }
  expect(delta.matchSeq).toBe(sets);
  return extension.reconcile({...save,...wrapCandidate(delta),rpg});
}
async function local(save:CandidateSave,elementTrainingV1=true,a633Career=false) {
  const authority=new MemoryAuthority();
  await authority.adopt(CANDIDATE_SLOT,encodeCandidate(save));
  const game=new CandidateCareer(authority,true,true,extension,true,false,{...options,elementTrainingV1,a633Career});
  const open=()=>game.open();
  return {game,open,write:async(action:CandidateAction)=>game.write(await open(),action)};
}
const train={type:'train-element',axis:'agility'} as const;

describe('cap-only free element training',()=>{
  it('enforces cap, finite elemental effort and isolated opt-in through the write authority',async()=>{
    expect(await (await local(stage(13))).write(train)).toBe('rejected');
    const at=stage(16);
    expect(at.delta.cleared).toBeLessThan(4);
    expect(await (await local(at,false)).write(train)).toBe('rejected');
    expect(await (await local(at,true,true)).write(train)).toBe('rejected');
    const exhausted=await local({...at,rpg:{...at.rpg!,effort:{...at.rpg!.effort,agility:90}}});
    expect(await exhausted.write(train)).toBe('rejected');
    const ready=await local(at);
    expect(await ready.write({type:'train-element',axis:'endurance' as 'agility'})).toBe('rejected');
    expect(await ready.write({type:'prepare',args:[false,'balanced']})).toBe('applied');
    expect(await ready.write(train)).toBe('rejected');
  });

  it('reopens a real timer and completes exactly +30 Air once, preserving XP, point budget, receipts and economy',async()=>{
    const baseline=stage(16);
    const c=await local(baseline);
    const old=(await c.open()).save;
    expect(netRushAccess(old.rpg!)).toBe(false);
    expect(await c.write(train)).toBe('applied');
    const pending=await c.open();
    expect(pending.save.earth?.remaining).toBe(60_000);
    expect(decodeCandidate(pending.row.payload,true,true,false)).toBeNull();
    expect(decodeCandidate(pending.row.payload,true,true,false,true)).toEqual(pending.save);
    expect(await c.write({type:'train-earth'})).toBe('rejected');
    expect(await c.write({type:'train-element',axis:'control'})).toBe('rejected');
    for(let i=1;i<=2;i++){
      const t=old.delta.clockMs+i*61_000;
      expect(await c.write({type:'advance',now:t})).toBe('applied');
      const trained=await c.open();
      expect(trained.save.earth).toBeUndefined();
      expect(trained.save.rpg?.effort.agility).toBe(i*15);
      expect(await c.write({type:'advance',now:t})).toBe('rejected');
      if(i===1) expect(await c.write(train)).toBe('applied');
    }
    const done=await c.open();
    expect(netRushAccess(done.save.rpg!)).toBe(true);
    expect(permanentRank(done.save.rpg!,'agility')).toBe(1);
    expect(availableSp(done.save.rpg!)).toBe(availableSp(old.rpg!));
    expect(done.save.rpg).toMatchObject({xp:old.rpg!.xp,earnedSets:old.rpg!.earnedSets,ranks:old.rpg!.ranks,
      effort:{power:0,agility:30,control:0,endurance:0}});
    expect(done.save.delta.athlete.economy).toEqual(old.delta.athlete.economy);
    expect(done.save.result).toEqual(old.result);
    expect(decodeCandidate(done.row.payload,true,true,false)).toBeNull();
    expect(decodeCandidate(done.row.payload,true,true,true,true)).toBeNull();
    const outside=await local(done.save,false);
    expect(await outside.game.recoverCorrupt()).toBe('rejected');
    expect(await c.write({type:'learn-net-rush'})).toBe('applied');
    expect(await c.write({type:'toggle-net-rush'})).toBe('applied');
    expect(await c.write({type:'prepare',args:[false,'balanced']})).toBe('applied');
    const selected=(await c.open()).save;
    expect(preparedLiveSetup(selected.delta,selected.rpg)?.progression).toMatchObject({tendency:'net_attacker'});
  });

  it('does not create a paid Endurance trainer receipt for an element session',()=>{
    const save=stage(16) as CandidateSave & {inc:IncState};
    const local={...save.inc!.local,endurance:9};
    const inc={...save.inc!,local,spentCents:investedCents(configOf(save.inc!),save.inc!.tier,local)};
    const finish=(id:string)=>{
      const before={...save,inc,earth:{id,remaining:1}};
      const after={...save,inc,rpg:{...save.rpg!,claimedTraining:[id]}};
      return afterAdvance<CandidateSave & {inc:IncState}>(before,after).inc;
    };
    const earth=finish(now+':earth:4');
    expect(earth?.last).toMatchObject({track:'endurance',kind:'drill'});
    expect(finish(now+':earth:4:agility')).toEqual(inc);
  });
});
