import {describe,it,expect} from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { freshInc } from '../incrementalV02/state';
import { freshWorldBlock } from '../careerWorld/model';
import { closeDeal, settleDeal, signDeal } from '../careerWorld/life';
import { contractChallenge, nextPartnerTrial, contractMatchHint } from './careerChallenge';
const fresh=createArchiveCareer(1000,'sport-stable');
const state={...fresh,cleared:2,matchSeq:13,wins:7};
const first={...state,cleared:1};
const inc={...freshInc(state),world:freshWorldBlock(state)};
const signed=signDeal(state,undefined,2400,'rayo')!;
const withDeal=(deals:typeof signed)=>({...inc,world:{...inc.world,deals}});
describe('earned career challenge projection',()=>{
 it('retains the actual sponsor goal and remaining sets without inventing a daily expiry',()=>{
   const active=contractChallenge(state,withDeal(signed))!;
   expect(active).toMatchObject({status:'active',badge:'Rayo 0/3',detail:'Win 3 sets with Aggression · 18 sets left'});
   expect(contractMatchHint(active,'balanced')).toContain('Aggression');
   expect(contractMatchHint(active,'net_pressure')).toContain('0/3');
   expect(contractChallenge(state,inc)).toBeUndefined();
   expect(contractChallenge({...state,matchSeq:signed.now!.by},withDeal(signed))).toBeUndefined();
 });
 it('only reports ready when the real settlement completes the contract, then clears on claim',()=>{
   const fact=(seq:number)=>({seq,won:true,plan:'net_pressure' as const,rival:'Lina & Hugo',partner:'partner_mateo',gamesFor:3,gamesAgainst:0,live:true,champion:false,ranked:false,veteran:false});
   const final=[14,15,16].reduce((d,seq)=>settleDeal(d,seq,fact(seq))!,signed);
   expect(final.now?.end).toBe('kept');
   expect(contractChallenge({...state,matchSeq:16},withDeal(final))).toMatchObject({status:'ready',badge:'$60 ready'});
   expect(contractChallenge({...state,matchSeq:16},withDeal(closeDeal(final)))).toBeUndefined();
   const missed=settleDeal(signed,signed.now!.by,undefined)!;
   expect(contractChallenge({...state,matchSeq:signed.now!.by},withDeal(missed))).toMatchObject({status:'ended',badge:'Contract ended'});
 });
 it('picks the next untried eligible partner and avoids an already pending trial',()=>{
   expect(nextPartnerTrial(fresh,inc)).toBeUndefined();
   expect(nextPartnerTrial(first,inc)).toBe('partner_sofia');
   expect(nextPartnerTrial(state,inc)).toBe('partner_lucas');
   expect(nextPartnerTrial({...state,trialPartner:'partner_sofia'},inc)).toBeUndefined();
   expect(nextPartnerTrial({...state,athlete:{...state.athlete,story:{...state.athlete.story,pairHistory:{partner_lucas:{played:1,wins:1,sessions:1}}}}},inc)).toBe('partner_sofia');
 });
});
