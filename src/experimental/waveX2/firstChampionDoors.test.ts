import { describe,it,expect } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { freshInc } from '../incrementalV02/state';
import { freshWorldBlock } from '../careerWorld/model';
import { signDeal, closeDeal } from '../careerWorld/life';
import { firstChampionDoors } from './firstChampionDoors';
const fresh=createArchiveCareer(1000,'sport-stable');
const first={...fresh,matchSeq:4,wins:3,cleared:1,titles:1};
const inc={...freshInc(first),world:freshWorldBlock(first)};
describe('first champion opportunities are read-only and independent',()=>{
  it('requires the actual first club and career world, never before or after it',()=>{
    expect(firstChampionDoors(first,inc)).toEqual({sofia:true,sponsor:true});
    expect(firstChampionDoors(fresh,inc)).toEqual({sofia:false,sponsor:false});
    expect(firstChampionDoors({...first,cleared:2},inc)).toEqual({sofia:false,sponsor:false});
    expect(firstChampionDoors(first,undefined)).toEqual({sofia:false,sponsor:false});
  });
  it('does not invite Sofia again if a trial or partnership already exists',()=>{
    expect(firstChampionDoors({...first,trialPartner:'partner_sofia'},inc)).toEqual({sofia:false,sponsor:true});
    expect(firstChampionDoors({...first,athlete:{...first.athlete,selectedPartnerId:'partner_sofia'}},inc)).toEqual({sofia:false,sponsor:true});
    expect(firstChampionDoors({...first,athlete:{...first.athlete,story:{...first.athlete.story,pairHistory:{partner_sofia:{played:1,wins:0,sessions:0}}}}},inc)).toEqual({sofia:false,sponsor:true});
  });
  it('does not label a signed or previously completed/dropped contract as a new offer',()=>{
    const signed=signDeal(first,undefined,1200,'rayo')!;
    expect(signed).not.toBeNull();
    expect(firstChampionDoors(first,{...inc,world:{...inc.world,deals:signed}})).toEqual({sofia:true,sponsor:false});
    expect(firstChampionDoors(first,{...inc,world:{...inc.world,deals:closeDeal(signed)}})).toEqual({sofia:true,sponsor:false});
  });
});
