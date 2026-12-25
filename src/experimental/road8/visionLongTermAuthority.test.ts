import {expect,it} from 'vitest';
import {MemoryAuthority} from '../liveSettlement/authority';
import {CandidateCareer,type CandidateSnapshot} from '../liveSettlement/candidateCareer';
import {CANDIDATE_SLOT,encodeCandidate,validRpg} from '../liveSettlement/candidateSave';
import {incExtension} from '../incrementalV02/extension';
import {cancelDeltaTour} from '../w19/deltaEngine';
import {commissionAllowed} from '../bplus/archive';
import {playCareer} from '../../../scripts/economy-pilot/playable';
import {BASE_SEED} from '../../../scripts/economy-pilot/trace';
import {rebuildReviewKey,respecPriceCents,respecRanks,validRebuildReceipt} from '../../lib/legacies/specializationRebuild';
import {allocate,creditSet,freshRpg,learnTechniqueV1,techniqueAccessV1,techniqueLearnedV1,techniqueEquippedV1,toggleTechniqueV1} from '../../lib/legacies/progression';
import {preparedLiveSetup} from '../liveSettlement/deltaAdapter';
import {LiveMatchRecorder,verifyLiveRecord} from '../liveSettlement/record';
import {CONVERGENCE_SCALE} from '../livePractice/sportingSetup';
import {worldChallenges,worldChallengePreparation,frozenWorldChallenge} from '../longTerm/worldChallenge';
import {npcPopulation} from '../longTerm/npcWorld';
import {renderToStaticMarkup} from 'react-dom/server';
import {createElement} from 'react';
import {WorldChallengeCard} from '../longTerm/WorldChallengeCard';
import {LongTermProvider} from '../longTerm/context';

const base={integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,
 techniqueMastery:true,athleteDevelopment:3 as const,clubRevisit:true,economyPilot:true,incremental3:true,a633Career:2 as const,premiumJourney:3 as const,controlJourney:true};
const make=(a:MemoryAuthority,longTerm=true)=>new CandidateCareer(a,true,true,incExtension('phase2-200',2,'rpg3'),true,false,{...base,visionLongTerm:longTerm?3 as const:false});
function action(s:CandidateSnapshot,paidCents=0) {
 const r=s.save.rpg!,d=s.save.delta;
 const axis=(['power','agility','control','endurance'] as const).find(a=>r.ranks[a]>0)!;
 return {type:'respec-v2' as const,after:{...r.ranks,[axis]:r.ranks[axis]-1},reviewed:rebuildReviewKey(r,d.athlete.createdAtMs,d.matchSeq),paidCents};
}
it('binds exact new Vision Long Term save and forbids a respec on fresh or historical controls',async()=>{
 const a=new MemoryAuthority(),g=make(a),start=await g.open(BASE_SEED);
 expect(start.save.visionLongTermV1).toBe(3);
 expect(worldChallenges(start.save.delta)).toEqual([]);
 expect(start.save).not.toHaveProperty('specializationRebuildV1');
 expect(commissionAllowed(start.save.delta,'1:racket:common',start.save.delta.archive!.revision)).toBe(false);
 await expect(make(a,false).open(BASE_SEED)).rejects.toThrow();
 expect(await make(a,false).reset(start.row.rev,BASE_SEED)).toBe("rejected");
 expect((await a.read(CANDIDATE_SLOT))!.payload).toBe(start.row.payload);
 const b=new MemoryAuthority(),old=await make(b,false).open(BASE_SEED);
 await expect(make(b,true).open(BASE_SEED)).rejects.toThrow();
 expect(await make(b,false).write(old,action(old))).toBe('rejected');
 expect((await b.read(CANDIDATE_SLOT))!.payload).toBe(old.row.payload);
 expect(await g.write(start,action(start))).toBe('rejected');
 for(const conflict of [{controlJourney:false},{cashCommission:true},{duplicateFocus:true},{specializationRebuild:true},{premiumJourney:2 as const}]) {
  expect(()=>new CandidateCareer(new MemoryAuthority(),true,true,incExtension('phase2-200',2,'rpg3'),true,false,{...base,...conflict,visionLongTerm:true})).toThrow();
 }
});

async function settleRevisit(g:CandidateCareer,s:CandidateSnapshot){
 expect(await g.write(s,{type:'prepare',args:[false,'balanced',undefined,false,'Mia & Leo'],postCrownLive:true,revisitClub:0})).toBe('applied');
 const reserved=await g.open(BASE_SEED),setup=preparedLiveSetup(reserved.save.delta,reserved.save.rpg!)!;
 const rec=new LiveMatchRecorder(setup,CONVERGENCE_SCALE);
 while(!rec.finished){const p=rec.newPoint();while(!p.result&&rec.withinBudget(p))p.step(null);rec.complete(p);}
 const signed=rec.build();expect(verifyLiveRecord(signed).ok).toBe(true);
 expect(await g.write(reserved,{type:'checkpoint',checkpoint:rec.checkpoint(),finished:signed})).toBe('applied');
 expect((await g.settle(signed,reserved.save.reservation!)).status).toBe('applied');
 return g.open(BASE_SEED);
}

it('charges an exact earned Cash debit once after a real post-Crown settlement, preserves historical paid-receipt separation',async()=>{
 // Existing deterministic career simulator authenticates a chest-only progression fixture; no human/device claim.
 let raw='';
 await playCareer(BASE_SEED,'returning','rpg3',120,'mixed',(save,n)=>{
  if(n===120){
   const delta=save.delta.tour?.active?cancelDeltaTour(save.delta):save.delta;
   raw=encodeCandidate({...save,delta,clubRevisitV1:1,premiumJourneyV1:3,unifiedA633V1:2,premiumControlJourneyV1:1,visionLongTermV1:3});
  }
 },[120],.15);
 expect(raw).toBeTruthy();
 const a=new MemoryAuthority(); await a.adopt(CANDIDATE_SLOT,raw);
 const g=make(a),crowned=await g.open(BASE_SEED);
 const witnessed=await settleRevisit(g,crowned);
 expect(techniqueAccessV1(witnessed.save.rpg!,'flat_drive')).toBe(true);
 const learned=await g.writeSnapshot(witnessed,{type:'learn-technique-v1',id:'flat_drive'});
 expect(learned.status).toBe('applied');
 if(learned.status!=='applied')return;
 const snap=learned.snapshot;
 const first=await g.writeSnapshot(snap,{...action(snap),after:{...snap.save.rpg!.ranks,power:0}});
 expect(first.status).toBe('applied');
 if(first.status!=='applied')return;
 expect(first.snapshot.save.delta.athlete.economy.cashCents).toBe(snap.save.delta.athlete.economy.cashCents);
 expect(await g.write(first.snapshot,action(first.snapshot))).toBe('rejected');
 expect(await g.write(first.snapshot,{...action(first.snapshot),type:'specialization-rebuild-v1'})).toBe('rejected');
 expect(techniqueLearnedV1(first.snapshot.save.rpg!,'flat_drive')).toBe(true);
 expect(techniqueAccessV1(first.snapshot.save.rpg!,'flat_drive')).toBe(false);
 const after=await settleRevisit(g,first.snapshot),price=respecPriceCents(after.save.rpg!);
 expect(price).toBeGreaterThan(0);
 expect(after.save.delta.athlete.economy.cashCents).toBeGreaterThan(price);
 expect(await g.write(after,action(after,price-1))).toBe('rejected');
 expect(await g.write(after,action(after,0))).toBe('rejected');
 const paid=await Promise.all([g.writeSnapshot(after,action(after,price)),g.writeSnapshot(after,action(after,price))]);
 expect(paid.map(x=>x.status).sort()).toEqual(["applied","stale"]);
 const reloaded=await make(a).open(BASE_SEED),r=reloaded.save.rpg!;
 expect(r.rebuildReceiptV1?.paidCents).toBe(price);
 expect(r.rebuildReceiptV1?.retainedProofs?.flat_drive).toEqual(snap.save.rpg!.ranks);
 expect(techniqueLearnedV1(r,'flat_drive')).toBe(true);
 expect(techniqueAccessV1(r,'flat_drive')).toBe(false);
 expect(reloaded.save.delta.athlete.economy.cashCents).toBe(after.save.delta.athlete.economy.cashCents-price);
 expect(reloaded.save.delta.athlete.economy.lifetimeSpentCents).toBe(after.save.delta.athlete.economy.lifetimeSpentCents+price);
 expect(validRpg(r)).toBe(false);
 expect(validRpg(r,true)).toBe(true);
 expect(respecRanks(r,r.ranks,price)).toBeUndefined();
 expect(await g.write(reloaded,action(reloaded,respecPriceCents(r)))).toBe('rejected');
 await expect(make(a,false).open(BASE_SEED)).rejects.toThrow();
 const {visionLongTermV1:_,...historical}=reloaded.save;
 const bad=new MemoryAuthority();await bad.adopt(CANDIDATE_SLOT,encodeCandidate(historical));
 await expect(make(bad,false).open(BASE_SEED)).rejects.toThrow();
 const settled=await settleRevisit(g,reloaded),fresh=await make(a).open(BASE_SEED);
 expect(fresh.save.delta.matchSeq).toBe(reloaded.save.delta.matchSeq+1);
 expect(fresh.save.rpg!.rebuildReceiptV1).toEqual(r.rebuildReceiptV1);
 // The same write may place the returned points again, never more than were returned.
 const spare=new MemoryAuthority();await spare.adopt(CANDIDATE_SLOT,encodeCandidate(fresh.save));
 const h=make(spare),spareStart=await h.open(BASE_SEED);
 const f=spareStart.save.rpg!,cents=respecPriceCents(f),taken=action(spareStart,cents),from=(['power','agility','control','endurance'] as const).find(a=>f.ranks[a]>0)!,to=from==='endurance'?'control' as const:'endurance' as const;
 expect(await h.write(spareStart,{...taken,place:{...taken.after,[to]:f.ranks[to]+12}})).toBe('rejected');
 expect(await h.write(spareStart,{...taken,place:{...taken.after,[from]:-1}})).toBe('rejected');
 const placed=await h.writeSnapshot(spareStart,{...taken,place:{...taken.after,[to]:f.ranks[to]+1}});
 expect(placed.status).toBe('applied');
 if(placed.status==='applied')expect((await make(spare).open(BASE_SEED)).save.rpg!.ranks).toEqual({...taken.after,[to]:f.ranks[to]+1});
 expect(fresh.save.result?.source).toBe('live');
 if(fresh.save.result?.source!=='live')throw new Error('Missing frozen preparation');
 expect(fresh.save.result.preparationRpg?.rebuildReceiptV1).toEqual(r.rebuildReceiptV1);
 expect(validRpg(fresh.save.result.preparationRpg,true)).toBe(true);
 expect(validRpg(fresh.save.result.preparationRpg)).toBe(false);
 expect(fresh.save.result.record.matchId).toBe(settled.save.result?.source==='live'?settled.save.result.record.matchId:undefined);
 expect(techniqueEquippedV1(fresh.save.rpg!,'flat_drive')).toBe(false);
 // The same athlete now selects an actual playable world-eligible pair, not a simulated winner.
 const choices=worldChallenges(fresh.save.delta);
 const eligible=choices.filter(p=>p.role==='world-eligible');
 expect(eligible.map(p=>p.rival)).toEqual(['Bruno & Alba','Santi & Clara']);
 expect(choices.some(p=>p.role==='veteran-exhibition'&&p.rival==='Mia & Leo')).toBe(true);
 const population=npcPopulation(fresh.save.identity);
 expect(choices.every(p=>population.some(n=>n.id===p.pairId&&n.authored))).toBe(true);
 expect(choices.some(p=>p.rival==='Helena & Marco')).toBe(false);
 const selected=eligible[0]!;
 for(const stale of [{...selected,career:selected.career+1},{...selected,seq:selected.seq-1},
  {...selected,pairId:'n96'},{...selected,role:'veteran-exhibition' as const},{...selected,rival:'Helena & Marco'}]){
  expect(worldChallengePreparation(fresh.save.delta,stale,'balanced')).toBeUndefined();
 }
 const panel=()=>createElement(WorldChallengeCard,{state:fresh.save.delta,t:(en:string)=>en,disabled:false,onPrepare:()=>{}});
 expect(renderToStaticMarkup(panel())).toBe('');
 expect(renderToStaticMarkup(createElement(LongTermProvider,{value:{active:true,crowned:true,rating:70,weekSets:0}},panel()))).toBe('');
 const html=renderToStaticMarkup(createElement(LongTermProvider,{value:{active:true,crowned:true,durableWorld:true,rating:70,weekSets:0}},panel()));
 expect(html).toContain('Bruno &amp; Alba');
 expect(html).toContain('Veteran exhibitions · no world credit');
 expect(html).not.toContain('Helena &amp; Marco');
 const c=worldChallengePreparation(fresh.save.delta,selected,'patient_defense','right')!;
 expect(c).not.toHaveProperty('revisitClub');
 expect(await g.write(fresh,c)).toBe('applied');
 const booked=await g.open(BASE_SEED);
 const projected=preparedLiveSetup(booked.save.delta,booked.save.rpg!)!;
 const identities=frozenWorldChallenge(selected,projected)!;
 expect(identities.map(x=>x.authored.name)).toEqual(['Bruno','Alba']);
 expect(identities.every(x=>x.activePolicy)).toBe(true);
 expect(projected.rivalName).toBe('Bruno & Alba');
 expect(booked.save.delta.draft?.plan).toBe('patient_defense');expect(projected.courtSideV1).toBe('right');
 expect(worldChallenges(booked.save.delta)).toEqual([]);
 expect(frozenWorldChallenge({...selected,pairId:'n96'},projected)).toBeUndefined();
 expect(frozenWorldChallenge(selected,{...projected,champion:true})).toBeUndefined();
 expect(await g.write(booked,{type:'canonical'})).toBe('rejected');
 const worldRec=new LiveMatchRecorder(projected,CONVERGENCE_SCALE);
 const rivalContacts=new Set<string>();
 while(!worldRec.finished){const point=worldRec.newPoint();while(!point.result&&worldRec.withinBudget(point))point.step(null);
  for(const e of point.events)if(e.kind==='stroke'&&(e.actor==='mia'||e.actor==='leo'))rivalContacts.add(e.actor);
  worldRec.complete(point);}
 expect([...rivalContacts].sort()).toEqual(['leo','mia']);
 const worldRecord=worldRec.build();expect(verifyLiveRecord(worldRecord).ok).toBe(true);
 expect(await g.write(booked,{type:'checkpoint',checkpoint:worldRec.checkpoint(),finished:worldRecord})).toBe('applied');
 expect((await g.settle(worldRecord,booked.save.reservation!)).status).toBe('applied');
 const actual=await make(a).open(BASE_SEED);
 expect(actual.save.delta.matchSeq).toBe(fresh.save.delta.matchSeq+1);
 expect(actual.save.rpg!.earnedSets.at(-1)).toBe(worldRecord.matchId);
 expect(actual.save.result).toMatchObject({source:'live',record:{matchId:worldRecord.matchId,setup:{rivalName:'Bruno & Alba'}}});
 expect(worldChallengePreparation(actual.save.delta,selected,'balanced')).toBeUndefined();

},300_000);


it('never forgets learned but dormant techniques across repeated free and paid rebuilds',()=>{
 const ids=Array.from({length:30},(_,i)=>i===0?'123456789abcde':'quick:'+i);
 let r={...freshRpg(),xp:360,sets:30,earnedSets:ids,techniqueProfileV1:'ordinary-techniques-v1' as const,
  athleteDevelopmentV1:3 as const,techniqueOrdinaryMatch:ids[0]!,ranks:{power:2,agility:2,control:2,endurance:0}};
 let learned=learnTechniqueV1(r,'overhead_finish');
 learned=learnTechniqueV1(learned,'soft_angle');
 learned=toggleTechniqueV1(learned,'overhead_finish');
 expect(techniqueLearnedV1(learned,'overhead_finish')).toBe(true);
 expect(techniqueEquippedV1(learned,'overhead_finish')).toBe(true);
 const first=respecRanks(learned,{...learned.ranks,power:0})!;
 expect(validRpg(first,true)).toBe(true);
 expect(techniqueAccessV1(first,'overhead_finish')).toBe(false);
 expect(techniqueLearnedV1(first,'overhead_finish')).toBe(true);
 expect(techniqueEquippedV1(first,'overhead_finish')).toBe(false);
 const advanced=creditSet(first,{id:'quick:30',won:false});
 const second=respecRanks(advanced,{...advanced.ranks,control:1},respecPriceCents(advanced))!;
 expect(validRpg(second,true)).toBe(true);
 expect(validRpg(second)).toBe(false);
 expect(second.rebuildReceiptV1?.retainedProofs?.overhead_finish).toEqual(learned.ranks);
 expect(techniqueLearnedV1(second,'overhead_finish')).toBe(true);
 expect(techniqueEquippedV1(second,'overhead_finish')).toBe(false);
 expect(validRpg({...second,effort:{...second.effort,power:90}},true)).toBe(true);
 const receipt=second.rebuildReceiptV1!;
 expect(validRebuildReceipt({...second,rebuildReceiptV1:{...receipt,retainedProofs:{...receipt.retainedProofs,overhead_finish:{power:0,agility:2,control:2,endurance:0}}}},true)).toBe(false);
 expect(validRebuildReceipt({...second,rebuildReceiptV1:{...receipt,retainedProofs:{...receipt.retainedProofs,glass_counter:learned.ranks}}},true)).toBe(false);
 let later=second;
 for(let i=0;i<25;i++)later=creditSet(later,{id:'later:'+i,won:false});
 const third=respecRanks(later,{...later.ranks,agility:1})!;
 expect(validRpg(third,true)).toBe(true);
 expect(third.rebuildReceiptV1?.retainedProofs?.overhead_finish).toEqual(learned.ranks);
 expect(techniqueLearnedV1(third,'overhead_finish')).toBe(true);
 const restored=allocate(allocate(allocate(third,'power'),'power'),'agility');
 expect(techniqueAccessV1(restored,'overhead_finish')).toBe(true);
 expect(learnTechniqueV1(restored,'overhead_finish')).toBe(restored);
 expect(techniqueEquippedV1(toggleTechniqueV1(restored,'overhead_finish'),'overhead_finish')).toBe(true);
 expect(validRpg(restored,true)).toBe(true);
});
