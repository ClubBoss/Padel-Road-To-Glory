import {describe,it,expect} from 'vitest';
import {createArchiveCareer} from '../v10g/sportFirst';
import type {DeltaState} from '../w19/deltaEngine';
import {getPartnerGrowth} from '../../core/progression/partnerGrowth';
import {veteranPartnerGrowth,validPartnerGrowthProfile,validEarnedPartnerGrowth,PARTNER_VETERAN_CAP} from './partnerVeteranGrowth';
const ids=['partner_mateo','partner_sofia','partner_lucas'] as const;
function state(id:string,played:number,wins:number,chemistry:number,crowned=true):DeltaState{
 const s=createArchiveCareer(1796800400000,'sport-stable');
 // Pure unit fixture only, never persisted or treated as authenticated history.
 return {...s,cleared:crowned?4:3,titles:crowned?4:3,athlete:{...s.athlete,selectedPartnerId:id,
  partnerChemistry:{...s.athlete.partnerChemistry,[id]:chemistry},story:{...s.athlete.story,pairHistory:{[id]:{played,wins,sessions:0}}}}};
}
describe('earned post-Crown partner growth TEST',()=>{
 it('leaves W18, early career, unearned or unselected partner unchanged',()=>{
  for(const id of ids){
   expect(veteranPartnerGrowth(state(id,128,39,100,false),id)).toBeUndefined();
   expect(veteranPartnerGrowth(state(id,128,8,100),id)).toBeUndefined();
   expect(veteranPartnerGrowth(state(id,128,39,93),id)).toBeUndefined();
   expect(veteranPartnerGrowth(state(id,15,9,100),id)).toBeUndefined();
  }
  const s=state('partner_mateo',128,39,100);
  expect(getPartnerGrowth(s.athlete,'partner_mateo').effectiveAxes).toEqual({power:10,agility:6,control:6});
  expect(veteranPartnerGrowth(s,'partner_sofia')).toBeUndefined();
 });
 it('projects distinct actual shared-history axes with diminishing bounded gain and no hero stat dependence',()=>{
  const s=state('partner_mateo',128,39,100),p=veteranPartnerGrowth(s,'partner_mateo')!;
  expect(p).toMatchObject({played:128,wins:39,chemistry:100,baseAxes:{power:10,agility:6,control:6},axes:{power:15.5,agility:8.5,control:10}});
  expect(veteranPartnerGrowth({...s,athlete:{...s.athlete,axes:{power:99,agility:99,control:99}}},'partner_mateo')).toEqual(p);
  const total=(id:string,n:number,w:number)=>{const q=veteranPartnerGrowth(state(id,n,w,100),id)!;return Object.values(q.axes).reduce((a,b)=>a+b,0)-Object.values(q.baseAxes).reduce((a,b)=>a+b,0);};
  for(const id of ids){
   expect(total(id,128,39)).toBeGreaterThan(total(id,50,15));
   expect(total(id,1e6,1e5)).toBeLessThanOrEqual(PARTNER_VETERAN_CAP);
   expect(total(id,200,60)-total(id,128,39)).toBeLessThan(total(id,128,39)-total(id,50,15));
  }
  expect(veteranPartnerGrowth(state('partner_sofia',128,39,100),'partner_sofia')!.axes.agility).toBeGreaterThan(15);
  expect(veteranPartnerGrowth(state('partner_lucas',128,39,100),'partner_lucas')!.axes.control).toBeGreaterThan(15);
 });
 it('rejects forged frozen axes, shared history, chemistry, identity and unknown fields',()=>{
  const s=state('partner_mateo',128,39,100),p=veteranPartnerGrowth(s,'partner_mateo')!;
  expect(validPartnerGrowthProfile(p)).toBe(true);
  expect(validEarnedPartnerGrowth(s,p,'partner_mateo')).toBe(true);
  expect(validPartnerGrowthProfile({...p,axes:{...p.axes,power:16}})).toBe(false);
  expect(validPartnerGrowthProfile({...p,baseAxes:{...p.baseAxes,control:50}})).toBe(false);
  expect(validPartnerGrowthProfile({...p,extra:true})).toBe(false);
  expect(validEarnedPartnerGrowth(s,{...p,played:129},'partner_mateo')).toBe(false);
  expect(validEarnedPartnerGrowth(s,p,'partner_sofia')).toBe(false);
  expect(validEarnedPartnerGrowth(state('partner_mateo',128,39,99),p,'partner_mateo')).toBe(false);
 });
});
