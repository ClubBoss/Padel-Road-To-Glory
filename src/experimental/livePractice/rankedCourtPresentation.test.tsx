import {expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {renderToStaticMarkup} from 'react-dom/server';
import {MemoryAuthority} from '../liveSettlement/authority';
import {CandidateCareer} from '../liveSettlement/candidateCareer';
import {CANDIDATE_SLOT} from '../liveSettlement/candidateSave';
import {incExtension} from '../incrementalV02/extension';
import {preparedLiveSetup} from '../liveSettlement/deltaAdapter';
import {INTEGRATED_RPG_V5} from './heroMasteryV1';
import {CONVERGENCE_SCALE,executionForSetup,setupBuilds} from './sportingSetup';
import {generatedWorldRoster,worldCourtPolicy} from '../longTerm/worldCourtProfile';
import {prepareDeltaMatch,lockDeltaTactic} from '../w19/deltaEngine';
import {rankedCourtPresentation,rankedCourtLabel,rankedChampionshipPoint} from './rankedCourtPresentation';
import {FrozenCourtCast,frozenRankedCourtCast} from './FrozenCourtCast';
import {ordinaryCourtVenue} from './ordinaryCourtVenue';
import {resolveVenueAtmosphere,venueIsIndoor} from '../integratedMatch/venueAtmosphere';
import {mapNativeArchiveToEquipmentLoadout} from '../integratedMatch/contract';
import {practiceFrame} from './practiceFrame';
import {LocomotionTracker,resolveAll} from './locomotion';
import {PracticePoint,replayPoint} from './simulation';
import {fullStamina} from './unifiedStamina';
import {courtFeel} from './courtFeel';
import {resolveGeneratedCastVisualProfile} from '../integratedMatch/castIdentity';
import type {PadelSpritePack} from '../integratedMatch/spriteAtlas';
import {premiumSport4Enabled} from '../longTerm/flag';

const t=(en:string)=>en,ru=(_:string,s:string)=>s;
const bank=new Proxy({}, {get:()=>({frames:[],status:'registered',contactProgress:.46,wristArcRad:.1})});
const pack={ready:true,alexByJersey:{starter:{navy:bank}},mateo:bank,mia:bank,leo:bank,nora:bank,sam:bank} as unknown as PadelSpritePack;

it('keeps ranked presentation separately gated and uses distinct palettes within the same venue',()=>{
 const q=new URLSearchParams('visionLongTerm1=7&premiumJourney1=3&premiumVisionControl1=1&assistedManual1=1');
 expect(premiumSport4Enabled(q)).toBe(false);q.set('premiumSport41','1');
 expect(premiumSport4Enabled(q)).toBe(true);q.append('premiumSport41','1');expect(premiumSport4Enabled(q)).toBe(false);
 const base=resolveVenueAtmosphere({frontierIndex:3});
 const national=resolveVenueAtmosphere({frontierIndex:3,rankedStage:'national'}),world=resolveVenueAtmosphere({frontierIndex:3,rankedStage:'world'});
 expect(national.id).toBe(base.id);expect(world.id).toBe(base.id);
 expect(national.netPostAccent).not.toBe(world.netPostAccent);expect(national.backdropFill).not.toBe(world.backdropFill);
 expect(venueIsIndoor({frontierIndex:3,rankedStage:'world'})).toBe(true);
 expect(resolveGeneratedCastVisualProfile('power','mia').baseBank).toBe('mia');
 expect(resolveGeneratedCastVisualProfile('power','leo').baseBank).toBe('leo');
 expect(resolveGeneratedCastVisualProfile('power','mia').kitTintRgb).not.toEqual(resolveGeneratedCastVisualProfile('control','mia').kitTintRgb);
});
it.skipIf(!process.env.PADEL_RANKED_VISUAL_CARRIER)('actual frozen generated-court projection: stage, earned gear, distinct neutral cast and live contact cues without replay changes',async()=>{
 const a=new MemoryAuthority(),g=new CandidateCareer(a,true,true,incExtension('phase2-200',2,'rpg3'),true,false,{
  integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,techniqueMastery:true,
  athleteDevelopment:3,clubRevisit:true,economyPilot:true,incremental3:true,a633Career:2,premiumJourney:3,controlJourney:true,visionLongTerm:7});
 const raw=JSON.parse(readFileSync(process.env.PADEL_RANKED_VISUAL_CARRIER!,'utf8')).row.payload;
 await a.adopt(CANDIDATE_SLOT,raw);const snap=await g.open();
 const s=snap.save.delta,rpg=snap.save.rpg!;
 const seen=[];
 for(const tier of ['national','world'] as const){
   const profile=generatedWorldRoster(snap.save.identity,23,tier)![0];
   const locked=lockDeltaTactic(prepareDeltaMatch(s,false,'balanced',undefined,false,profile.name,undefined,undefined,profile),'balanced');
   const draft={...locked.draft!,rankedCupEventV1:{format:tier==='national'?'cup-national-v1' as const:'cup-world-v1' as const,ordinal:3,leg:0 as const,rivalId:profile.pairId},
      premiumJourneyV1:3 as const,primeSportV1:3 as const,heroMasteryV1:INTEGRATED_RPG_V5,staminaCareerV1:1 as const,a633CareerV1:2 as const,
      opponentPolicyV1:worldCourtPolicy(profile),courtSideV1:'right' as const};
   const setup=preparedLiveSetup({...locked,draft},rpg)!;
   const desc=rankedCourtPresentation(true,setup)!;expect(desc.generated).toBe(true);
   expect(desc.venue).toEqual({frontierIndex:3,rankedStage:tier});expect(ordinaryCourtVenue(true,setup)).toBeUndefined();
   expect(rankedCourtPresentation(false,setup)).toBeUndefined();
   expect(rankedCourtPresentation(true,{...setup,rivalName:'Bruno & Alba'})).toBeUndefined();
   expect(rankedCourtLabel(desc,t)).toContain('Semifinal');expect(rankedChampionshipPoint(desc,'near',t)).toBeUndefined();
   const final=rankedCourtPresentation(true,{...setup,rankedCupEventV1:{...setup.rankedCupEventV1!,leg:1}})!;
   expect(rankedCourtLabel(final,ru)).toContain('Финал');
   expect(rankedChampionshipPoint(final,'near',t)).toBe('Championship point');
   expect(rankedChampionshipPoint(final,'far',ru)).toBe('Чемпионский мяч соперников');
   const builds=setupBuilds(setup,CONVERGENCE_SCALE),equipment=mapNativeArchiveToEquipmentLoadout(draft.archiveLoadout);
   const cast=frozenRankedCourtCast(true,{source:'career',setup,builds,equipment},{name:'Nina',kitColor:'tide'})!;
   const html=renderToStaticMarkup(<FrozenCourtCast cast={cast} t={t} />);
   expect(html).toContain('Nina &amp; '+cast.partner.name);expect(html).toContain('live-ranked-rival-crest');expect(cast.rival).toBe(profile.name);
   expect(html).not.toContain('data-winner');
   const [mia,leo]=profile.name.split(' & ');
   const point=new PracticePoint('prep_attack',16,setup.styles,builds,'near',undefined,executionForSetup(setup,CONVERGENCE_SCALE),undefined,setup.opponentPolicyV1,fullStamina());
   const names={alex:setup.athletes[0].name,mateo:setup.athletes[1].name,mia:mia!,leo:leo!};
   const tracker=new LocomotionTracker(true,true,true);
   while(!point.result&&point.tick<450&&!point.events.some(e=>e.kind==='stroke'&&e.incoming>0))point.step(null);
   const contact=point.events.find(e=>e.kind==='stroke'&&e.incoming>0);
   expect(contact).toBeTruthy();
   const before=JSON.stringify(point.replayData());
   const render=(reduced:boolean)=>practiceFrame(point,0,pack,point.events.filter(e=>e.kind==='surface'),'en',resolveAll(tracker,point),[],'landing',
     {names,equipment,generatedCast:{style:profile.style}},'premium-v1',false,reduced,true,true,true,true,{name:'Nina',kitColor:'tide'});
   const frame=render(false);
   expect(frame.actors[0]).toMatchObject({displayName:'Nina',equipment,heroKitColor:'tide'});
   expect(frame.actors[1]?.displayName).toBe(setup.athletes[1].name);
   for(const [i,actor] of frame.actors.slice(2).entries()){expect(actor.displayName).toBe(profile.name.split(' & ')[i]);expect(actor.identitySupported).toBe(false);expect(actor.identity).toBe('unknown');expect(actor.generatedCast?.style).toBe(profile.style);}
   const reduced=courtFeel(render(true),point,'landing',true,true,true,false,true,true);
   expect(reduced.ball.position).toEqual(frame.ball.position);expect(reduced.impactBurst).toBeUndefined();expect(JSON.stringify(point.replayData())).toBe(before);
   while(!point.result&&point.tick<2400)point.step(null);
   expect(point.result).toBeDefined();expect(replayPoint(point.replayData()).events).toEqual(point.events);
   seen.push({tier,name:profile.name,style:profile.style,contact});
 }
 expect(seen).toHaveLength(2);
 // The controlled preparation is not injected into the qualified career or its reward ledger.
 expect((await g.open()).row.payload).toBe(snap.row.payload);
});
