import { expect, it } from 'vitest';
import { BASE_RACKET_V1, CONTROL_RACKET_V2, POWER_RACKET_V2 } from '../bplus/racketChoiceV1';
import { creditSet, freshRpg } from '../../lib/legacies/progression';
import { CandidateCareer } from '../liveSettlement/candidateCareer';
import { MemoryAuthority } from '../liveSettlement/authority';
import { incExtension } from '../incrementalV02/extension';
import { advanceBall } from '../livePractice/ball';
import { PracticePoint, RACKET_D23_RPG_V5, STEP } from '../livePractice/simulation';
import { CONVERGENCE_SCALE, executionForSetup } from '../livePractice/sportingSetup';
import type { DeltaState } from '../w19/deltaEngine';
import { tunedRacketWarmup } from './tunedRacketWarmup';

const matchId='c0ffee12345678';
const rpg=creditSet(freshRpg(),{id:matchId,won:true});
async function fixture(model: typeof POWER_RACKET_V2 | typeof CONTROL_RACKET_V2):Promise<DeltaState> {
  const game = new CandidateCareer(new MemoryAuthority(),true,true,incExtension('phase2-200',2));
  const {save:{delta}}=await game.open(1796800400000);
  // Model projection of a legal offer shape, not a saved row or evidence of an earned choice.
  return {...delta,cleared:1,matchSeq:1,preparedAxis:'agility',archive:{...delta.archive!,
    owned:[BASE_RACKET_V1],equipped:{racket:BASE_RACKET_V1},
    cases:[{kind:'earned',tier:1,seq:1,milestone:'milestone:first-win',draws:[{id:BASE_RACKET_V1,duplicate:false}],ppHalf:0,cashCents:0}],
    racketChoiceV1:{version:2,issuedUnder:'integrated-rpg-v5',caseIndex:0,seq:1,matchId,selected:model}}};
}

function contact(loaded: NonNullable<ReturnType<typeof tunedRacketWarmup>>['loaded'], glass:boolean) {
  const version=executionForSetup(loaded.setup,CONVERGENCE_SCALE);
  expect(version).toBe(RACKET_D23_RPG_V5);
  const p=new PracticePoint(glass?'glass':'prep_attack',16,loaded.setup.styles,loaded.builds,'near',undefined,version,undefined,loaded.setup.opponentPolicyV1);
  for (let i=0;i<600&&!p.result;i++){
    const start=p.events.length;
    p.step(null,glass?{x:0.15,y:0.70}:undefined,glass?{held:true}:undefined);
    const hit=p.events.slice(start).find(e=>e.kind==='stroke'&&e.actor==='alex');
    if(hit?.kind!=='stroke'||!hit.target)continue;
    const flight={...p.ball};
    let floor:{x:number;z:number}|undefined;
    for(let j=0;j<300;j++){
      const end=advanceBall(flight,STEP,c=>{if(c.surface==='floor'&&c.team==='far')floor={x:c.x,z:c.z};});
      if(floor)return {hit,error:Math.hypot(floor.x-hit.target.x,floor.z-hit.target.z)};
      if(end) break;
    }
    throw Error('No legal far-side first bounce');
  }
  throw Error('No Alex contact');
}

it('passes the validated model into the existing court execution on the two relevant feeds',async()=>{
  const d=await fixture(POWER_RACKET_V2), p=await fixture(CONTROL_RACKET_V2), before=structuredClone([d,p]);
  const drive=tunedRacketWarmup(d,rpg,'Lina & Hugo')!, precision=tunedRacketWarmup(p,rpg,'Lina & Hugo')!;
  expect(drive).toMatchObject({model:POWER_RACKET_V2,drill:undefined,loaded:{builds:{alex:{racketProfileV2:'power'}}}});
  expect(precision).toMatchObject({model:CONTROL_RACKET_V2,drill:'glass',loaded:{builds:{alex:{racketProfileV2:'control'}}}});
  expect(drive.loaded.setup.staminaCareerV1).toBeUndefined();
  const fast=contact(drive.loaded,false), comparison=contact(precision.loaded,false);
  expect(fast.hit.action).toBe('smash');
  expect(comparison.hit).toMatchObject({action:'smash',tick:fast.hit.tick});
  expect(fast.hit.speed).toBeGreaterThan(comparison.hit.speed);
  const glass=contact(precision.loaded,true), glassControl=contact(drive.loaded,true);
  expect(glass.hit).toMatchObject({offGlass:true,requested:'finesse',resolved:'finesse',
    tick:glassControl.hit.tick,target:glassControl.hit.target});
  expect(glass.error).toBeLessThan(glassControl.error);
  expect([d,p]).toEqual(before);
});

it('rejects missing receipts, wrong earned history, starter/old versions and ineligible opponents',async()=>{
  const s=await fixture(CONTROL_RACKET_V2);
  expect(tunedRacketWarmup(s,rpg,'Mia & Leo')).toBeUndefined();
  expect(tunedRacketWarmup(s,{...rpg,earnedSets:['different']},'Lina & Hugo')).toBeUndefined();
  const archive=s.archive!;
  expect(tunedRacketWarmup({...s,archive:{...archive,cases:[]}},rpg,'Lina & Hugo')).toBeUndefined();
  expect(tunedRacketWarmup({...s,archive:{...archive,equipped:{}}},rpg,'Lina & Hugo')).toBeUndefined();
  expect(tunedRacketWarmup({...s,archive:{...archive,racketChoiceV1:{version:1,caseIndex:0,seq:1,matchId,
    selected:'1:racket:common:control-v1'}}},rpg,'Lina & Hugo')).toBeUndefined();
  expect(tunedRacketWarmup({...s,trialPartner:'partner_sofia'},rpg,'Lina & Hugo')).toBeUndefined();
});
