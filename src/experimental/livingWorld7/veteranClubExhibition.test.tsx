import { expect,it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { localCareerUrl } from '../../../scripts/local-career-profile.mjs';
import { playCareer } from '../../../scripts/economy-pilot/playable';
import { BASE_SEED } from '../../../scripts/economy-pilot/trace';
import { CANDIDATE_SLOT } from '../liveSettlement/candidateSave';
import { archiveModel } from '../bplus/archive';
import { cancelDeltaTour,deltaFrontier,lockDeltaTactic,prepareDeltaMatch } from '../w19/deltaEngine';
import { INTEGRATED_RPG_V5 } from '../livePractice/heroMasteryV1';
import { d23RivalPolicyForOrdinaryLive } from '../livePractice/d23RivalAdapter';
import { preparedLiveSetup } from '../liveSettlement/deltaAdapter';
import { clubExhibitionRally } from '../livePractice/clubExhibitionRally';
import { LiveSet } from '../livePractice/liveSet';
import { RACKET_CONVERGENCE_V1,RACKET_D23_STAMINA_TECHNIQUES,type PracticePoint } from '../livePractice/simulation';
import { staminaAfterAttempt,fullStamina } from '../livePractice/unifiedStamina';
import { clubExhibitionSetup,veteranClubEnabled,veteranClubExhibitionSetup } from './clubExhibition';
import { WorldBook } from './LivingWorld';

const url=localCareerUrl({profile:'full',unifiedAlpha:true,veteranClub:true});
const entry=url;

it('admits only the explicit ordinary local Unified veteran route',()=>{
 const gate=(u:URL)=>veteranClubEnabled(u.pathname,u.hostname,u.searchParams);
 expect(gate(url)).toBe(true);
 expect(()=>localCareerUrl({profile:'full',unifiedAlpha:true,veteranClub:true,unifiedA633:true,unifiedA633V2:true})).toThrow();
 expect(()=>localCareerUrl({profile:'full',unifiedAlpha:true,veteranClub:true,economyPilot:true})).toThrow();
 for(const key of ['a633Career1','unifiedA6331','assistedManual1','premiumEconomyTest1','rpgIncremental3','duplicateFocus1','cashCommission1','clubRivalChoices1','clubGearTrial1','offline']){
  const altered=new URL(url);altered.searchParams.set(key,'1');expect(gate(altered)).toBe(false);
 }
 const noFlag=new URL(url);noFlag.searchParams.delete('veteranClub1');expect(gate(noFlag)).toBe(false);
 const wrong=new URL(url);wrong.searchParams.append('veteranClub1','1');expect(gate(wrong)).toBe(false);
 expect(veteranClubEnabled('/playtest','example.com',url.searchParams)).toBe(false);
 expect(veteranClubEnabled('/practice/live','localhost',url.searchParams)).toBe(false);
});

it('replays a real earned progressed ordinary athlete against two familiar veteran styles in a detached legal set',async()=>{
 await playCareer(BASE_SEED,'returning',false,100,'mixed',async(save,n,authority)=>{
  if(n!==100)return;
  expect(save.delta.cleared).toBe(4);
  // Leave the actual optional tour via the already lawful action, no invented
  // gear/rank/XP/claim. The exhibition itself never changes this state.
  const state=cancelDeltaTour(save.delta),rpg=save.rpg!;
  const before=JSON.stringify({state,rpg}),rowBefore=await authority.read(CANDIDATE_SLOT);
  const base=clubExhibitionSetup(state,0,'Mia & Leo','balanced','right')!;
  const legacyNora=clubExhibitionSetup(state,0,'Nora & Sam','balanced','right')!;
  const balanced=veteranClubExhibitionSetup(state,rpg,0,'Mia & Leo','balanced','right',entry)!;
  const retrievers=veteranClubExhibitionSetup(state,rpg,0,'Nora & Sam','balanced','right',entry)!;
  expect(balanced.veteranClubExhibitionV1).toBe(1);expect(retrievers.veteranClubExhibitionV1).toBe(1);
  expect(base.veteranClubExhibitionV1).toBeUndefined();
  expect(clubExhibitionRally(base,new LiveSet(),0).racketVersion).toBe(RACKET_CONVERGENCE_V1);
  expect(balanced.setup.seed).toContain(':exhibition:veteran-v1:');
  expect(retrievers.setup.athletes[2].effective.agility).toBeGreaterThan(retrievers.setup.athletes[2].effective.power);
  expect(balanced.setup.athletes[2].effective.power).toBeGreaterThan(base.setup.athletes[2].effective.power);
  expect(retrievers.setup.athletes[2].effective.agility).toBeGreaterThan(legacyNora.setup.athletes[2].effective.agility);
  expect(retrievers.setup.opponentPolicyV1?.far).toEqual(['defensive_retriever','lob_specialist']);
  expect(balanced.setup.opponentPolicyV1?.far).toEqual(['all_rounder','all_rounder']);
  expect(retrievers.setup.partnerId).toBe(state.athlete.selectedPartnerId);
  // Compare the athlete to a normally admitted ordinary frozen preparation
  // on the same actual career: current gear, Merge, ranks/technique and partner.
  const rival=deltaFrontier(state).ordinaryRivals[0]!.name,stable={...state,preparedAxis:undefined};
  const lock=lockDeltaTactic(prepareDeltaMatch(stable,false,'balanced',undefined,false,rival),'balanced');
  const policy=d23RivalPolicyForOrdinaryLive(lock.draft!,true)!;
  const actual=preparedLiveSetup({...lock,draft:{...lock.draft!,heroMasteryV1:INTEGRATED_RPG_V5,opponentPolicyV1:policy,staminaCareerV1:1,courtSideV1:'right'}},rpg)!;
  expect(retrievers.setup.athletes.slice(0,2)).toEqual(actual.athletes.slice(0,2));
  expect(retrievers.setup.techniqueLoadoutV1).toEqual(actual.techniqueLoadoutV1);
  expect(retrievers.setup.unifiedKitV1).toEqual(actual.unifiedKitV1);
  expect(retrievers.setup.unifiedKitV1?.length).toBeGreaterThan(2);
  expect(retrievers.setup.seed).not.toBe(actual.seed);
  expect(retrievers.setup.partnerId).toBe(actual.partnerId);
  // Existing short-set law and actual current-family kernel, deterministic
  // legal serves, recovery carried with the same ordinary first-fault rule.
  const set=new LiveSet(),points:PracticePoint[]=[];
  let previous:PracticePoint|undefined;
  for(let i=0;i<200&&!set.winner;i++){
    const point=clubExhibitionRally(retrievers,set,i,false,previous);
    expect(point.racketVersion).toBe(RACKET_D23_STAMINA_TECHNIQUES);
    expect(point.unifiedStaminaV1).toEqual(previous?.result?staminaAfterAttempt(previous.athletes,previous.result.reason!=='service_fault'||previous.serve?.attempt===2):fullStamina());
    for(let tick=0;tick<4000&&!point.result;tick++)point.step(null);
    expect(point.result).toBeDefined();set.record(point.result!,point.hits);points.push(point);previous=point;
  }
  expect(set.winner).toBeDefined();
  expect(points.reduce((n,p)=>n+p.hits,0)).toBeGreaterThan(set.history.length);
  expect(points.some(p=>Object.values(p.unifiedStaminaV1??{}).some(x=>x<.99))).toBe(true);
  expect(veteranClubExhibitionSetup({...state,draft:lock.draft},rpg,0,'Mia & Leo','balanced',undefined,entry)).toBeUndefined();
  expect(veteranClubExhibitionSetup(state,rpg,3,rival,'balanced',undefined,entry)).toBeUndefined();
  expect(veteranClubExhibitionSetup({...state,cleared:3},rpg,0,'Mia & Leo','balanced',undefined,entry)).toBeUndefined();
  const book={state,initialProfile:'Nora & Sam',exhibitHost:entry.hostname,exhibitSearch:entry.search,onExhibition:()=>{},showSeason:false};
  const html=renderToStaticMarkup(<WorldBook {...book} ru={false} t={en=>en}/>);
  expect(html).toContain('Play veteran exhibition');expect(html).toContain('No rewards or career progress');
  expect(renderToStaticMarkup(<WorldBook {...book} ru={true} t={(_,ru)=>ru}/>)).toContain('Сыграть ветеранский сет');
  const control=new URL(entry);control.searchParams.delete('veteranClub1');
  expect(renderToStaticMarkup(<WorldBook {...book} exhibitSearch={control.search} ru={false} t={en=>en}/>)).not.toContain('Play veteran exhibition');
  expect(JSON.stringify({state,rpg})).toBe(before);
  expect(await authority.read(CANDIDATE_SLOT)).toEqual(rowBefore);
  expect(await authority.claim(retrievers.setup.seed)).toBeUndefined();
  if(process.env.PADEL_VETERAN_NATIVE_FIXTURE){
    const {writeFileSync}=await import('node:fs');
    writeFileSync(process.env.PADEL_VETERAN_NATIVE_FIXTURE,JSON.stringify({row:rowBefore,claims:[]}));
  }
  if(process.env.PADEL_VETERAN_PROOF){
    const {writeFileSync}=await import('node:fs');
    writeFileSync(process.env.PADEL_VETERAN_PROOF,JSON.stringify({seq:n,base:legacyNora.setup.athletes[2].effective,
      veteran:retrievers.setup.athletes[2].effective,hero:retrievers.setup.athletes[0].effective,partner:retrievers.setup.athletes[1].effective,
      earnedKit:retrievers.setup.unifiedKitV1?.map(x=>({...x,grade:archiveModel(x.id).grade})),techniqueLoadout:retrievers.setup.techniqueLoadoutV1,policy:retrievers.setup.opponentPolicyV1,
      pairPoints:set.history.reduce((p,x)=>({...p,[x.winner]:p[x.winner]+1}),{near:0,far:0}),
      score:set.games,attempts:points.length,staminaBeforeSecond:points[1]?.unifiedStaminaV1,byteIdentical:true},null,2));
  }
 },[100]);
},90000);
