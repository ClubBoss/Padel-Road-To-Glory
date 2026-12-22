import {expect,it} from 'vitest';
import {localCareerUrl} from '../../../scripts/local-career-profile.mjs';
import {generatedPremium4ControlCourt,premium4ControlEnabled} from './premium4Control';
import {generatedWorldRoster,worldCourtPolicy} from '../longTerm/worldCourtProfile';
import {RACKET_D23_STAMINA_A633_TECHNIQUES_V2} from './simulation';
import {isA633CareerFeedback} from './reachPrepFeedback';
import {type SportingSetup} from './sportingSetup';

const url=localCareerUrl({profile:'full',premiumJourney:3 as never,visionControlJourney:true,visionLongTerm:7 as never,assistedManual:true,clubRevisit:true,
 unifiedA633:true,unifiedA633V2:true,unifiedAlpha:true,closedAlpha:true,staminaCareer:true,careerMastery:true,economyPilot:true,incremental3:true});
url.searchParams.set('premiumSport41','1');
const enabled=()=>premium4ControlEnabled(url.pathname,url.hostname,url.searchParams);
it('admits only explicit isolated Premium4 local control, never historical, ordinary or external profiles',()=>{
 expect(enabled()).toBe(true);
 for(const [key,value] of [['visionLongTerm1','6'],['premiumSport41','0'],['assistedManual1','0'],['premiumVisionControl1','0']]){
  const q=new URLSearchParams(url.search);q.set(key!,value!);expect(premium4ControlEnabled(url.pathname,url.hostname,q)).toBe(false);
 }
 const duplicate=new URLSearchParams(url.search);duplicate.append('premiumSport41','1');expect(premium4ControlEnabled(url.pathname,url.hostname,duplicate)).toBe(false);
 expect(premium4ControlEnabled('/practice/live',url.hostname,url.searchParams)).toBe(false);
 expect(premium4ControlEnabled(url.pathname,'example.com',url.searchParams)).toBe(false);
});
it.each(['national','world'] as const)('admits the genuine offline %s controller for A633 prep/cancel and rejects identity or protected substitutions',tier=>{
 const p=generatedWorldRoster('1796800400000',23,tier)![0];
 const setup={frontierIndex:3,champion:false,rivalName:p.name,seq:128,seed:p.identity+':delta:128',
  unifiedAlphaV1:1,staminaCareerV1:1,a633CareerV1:2,premiumJourneyV1:3,primeSportV1:3,
  rankedCupEventV1:{format:tier==='national'?'cup-national-v1':'cup-world-v1',ordinal:3,leg:0,rivalId:p.pairId},
  worldCourtV1:p,opponentPolicyV1:worldCourtPolicy(p)} as unknown as SportingSetup;
 expect(generatedPremium4ControlCourt(true,enabled(),setup)).toBe(true);
 expect(isA633CareerFeedback({ordinary:generatedPremium4ControlCourt(true,enabled(),setup),execution:RACKET_D23_STAMINA_A633_TECHNIQUES_V2,frozen:setup})).toBe(true);
 expect(generatedPremium4ControlCourt(false,enabled(),setup)).toBe(false);
 expect(generatedPremium4ControlCourt(true,false,setup)).toBe(false);
 for(const bad of [{...setup,champion:true},{...setup,arenaElite:true},{...setup,rivalName:'Bruno & Alba'},
  {...setup,a633CareerV1:1},{...setup,premiumJourneyV1:2},{...setup,primeSportV1:2},
  {...setup,rankedCupEventV1:{...setup.rankedCupEventV1!,format:'cup-regional-v1'}},
  {...setup,worldCourtV1:{...p,axes:{...p.axes,power:p.axes.power+1}}}])
  expect(generatedPremium4ControlCourt(true,enabled(),bad as SportingSetup)).toBe(false);
});
