import {expect,it} from 'vitest';
import {readFileSync,writeFileSync} from 'node:fs';
import {MemoryAuthority} from '../liveSettlement/authority';
import {CandidateCareer,canStartRankedCup,type CandidateAction} from '../liveSettlement/candidateCareer';
import {CANDIDATE_SLOT} from '../liveSettlement/candidateSave';
import {incExtension,type IncSave} from '../incrementalV02/extension';
import {preparedLiveSetup} from '../liveSettlement/deltaAdapter';
import {LiveMatchRecorder,verifyLiveRecord} from '../liveSettlement/record';
import {CONVERGENCE_SCALE} from '../livePractice/sportingSetup';
import {rankedCupBinding,type RankedCupTier} from '../longTerm/rankedCup';
import {startHomeProgram} from '../v10c/development';

it.skipIf(!process.env.PADEL_PREMIUM4_CARRIER)('earned career invests in lawful actual development then plays each newly earned qualified tier once',async()=>{
 const carrier=JSON.parse(readFileSync(process.env.PADEL_PREMIUM4_CARRIER!,'utf8'));
 const prepared=process.env.PADEL_PREMIUM4_TRAINED_CARRIER?JSON.parse(readFileSync(process.env.PADEL_PREMIUM4_TRAINED_CARRIER,'utf8')):undefined;
 const a=new MemoryAuthority();await a.adopt(CANDIDATE_SLOT,(prepared??carrier).row.payload);
 const make=()=>new CandidateCareer(a,true,true,incExtension('phase2-200',2,'rpg3'),true,false,{
 integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,
 techniqueMastery:true,athleteDevelopment:3,clubRevisit:true,economyPilot:true,incremental3:true,a633Career:2,premiumJourney:3,controlJourney:true,visionLongTerm:7,rankedRosterPolicy:2});
 const g=make();let s=await g.open();const base=new MemoryAuthority();await base.adopt(CANDIDATE_SLOT,carrier.row.payload);const initial=await new CandidateCareer(base,true,true,incExtension('phase2-200',2,'rpg3'),true,false,{integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,techniqueMastery:true,athleteDevelopment:3,clubRevisit:true,economyPilot:true,incremental3:true,a633Career:2,premiumJourney:3,controlJourney:true,visionLongTerm:7}).open();
 const report:{before:unknown;development?:unknown;legs:unknown[];events:unknown[];after?:unknown}={before:{seq:initial.save.delta.matchSeq,axes:initial.save.delta.athlete.axes,cash:initial.save.delta.athlete.economy.cashCents},legs:[],events:[]};
 const claims=[...(carrier.claims??[])];
 const act=async(action:CandidateAction)=>{const result=await g.write(s,action,s.save.delta.clockMs);expect(result,JSON.stringify(action)).toBe('applied');s=await g.open();};
 expect(s.save.delta.matchSeq).toBe(128);expect(canStartRankedCup(s.save,'national',2)).toBe(false);
 // Existing earned Cash: move from completed Home2 and buy a bounded balanced trainer package, never direct gear.
 if(!prepared){
 const inc=(s.save as IncSave).inc!;
 expect(inc.tier).toBe(2);
 if(await g.write(s,{type:'ext',op:{op:'move'}},s.save.delta.clockMs)==='applied'){
  s=await g.open();for(const track of ['power','agility','control','endurance','computer']) {
   const result=await g.write(s,{type:'ext',op:{op:'buy',track,count:8}},s.save.delta.clockMs);
   if(result==='applied')s=await g.open();
  }
 }
 // A fixed, predeclared block of genuine focused practice; no direct axis/XP editing or adaptive match rerolls.
 for(let i=0;i<6;i++)for(const axis of ['power','agility','control'] as const){
  await act({type:'develop',change:d=>startHomeProgram(d,axis,true)});
  const duration=s.save.delta.development?.home?.remainingMs;expect(duration).toBeGreaterThan(0);
  await act({type:'advance',now:s.save.delta.clockMs+duration!});
  expect(s.save.delta.development?.home).toBeNull();
 }
 }else expect(prepared.claims).toEqual(carrier.claims);
 const trained=s.save.delta;
 expect(trained.matchSeq).toBe(initial.save.delta.matchSeq);expect(s.save.rpg?.earnedSets).toEqual(initial.save.rpg?.earnedSets);
 expect(Object.values(trained.athlete.axes).reduce((x,y)=>x+y,0)).toBeGreaterThan(Object.values(initial.save.delta.athlete.axes).reduce((x,y)=>x+y,0));
 report.development={axes:trained.athlete.axes,home:(s.save as IncSave).inc?.tier,elapsed:trained.clockMs-initial.save.delta.clockMs,cash:trained.athlete.economy.cashCents,seq:trained.matchSeq};
 const output=process.env.PADEL_PREMIUM4_OUTPUT;
 const write=()=>{if(output)writeFileSync(output,JSON.stringify({row:s.row,claims}));};
 write();
 for(const tier of ['regional','national','world'] as RankedCupTier[]){
  if(!canStartRankedCup(s.save,tier,2))break;
  await act({type:'ranked-cup-start',tier});
  do{
   const binding=rankedCupBinding(s.save.rankedCupV1)!;
   await act({type:'prepare-ranked-cup',ordinal:binding.ordinal,leg:binding.leg,plan:'balanced',courtSideV1:'right'});
   const setup=preparedLiveSetup(s.save.delta,s.save.rpg!)!;expect(setup).toBeTruthy();
   const rec=new LiveMatchRecorder(setup,CONVERGENCE_SCALE);
   while(!rec.finished){const p=rec.newPoint();while(!p.result&&rec.withinBudget(p))p.step(null);rec.complete(p);}
   const record=rec.build();expect(verifyLiveRecord(record).ok).toBe(true);
   await act({type:'checkpoint',checkpoint:rec.checkpoint(),finished:record});
   expect((await g.settle(record,s.save.reservation!)).status).toBe('applied');
   expect((await g.settle(record,s.save.reservation!)).status).toBe('duplicate');
   claims.push(await a.claim(record.slot));s=await make().open();write();
   report.legs.push({tier,leg:binding.leg,rival:setup.rivalName,world:setup.worldCourtV1,outcome:record.outcome,seq:s.save.delta.matchSeq,matchId:record.matchId});
  }while(s.save.rankedCupV1?.active);
  const event=s.save.rankedCupV1!.completed.at(-1)!;
  report.events.push({tier,ordinal:event.ordinal,won:event.legs.length===2&&event.legs.every(l=>l.won),legs:event.legs});
  if(!(event.legs.length===2&&event.legs.every(l=>l.won)))break;
 }
 expect(s.save.delta.titles).toBe(initial.save.delta.titles);
 expect(s.save.delta.matchSeq-initial.save.delta.matchSeq).toBe(claims.length-carrier.claims.length);
 report.after={seq:s.save.delta.matchSeq,claims:claims.length,qualifiesNational:canStartRankedCup(s.save,'national',2),qualifiesWorld:canStartRankedCup(s.save,'world',2)};
 if(process.env.PADEL_PREMIUM4_EVIDENCE)writeFileSync(process.env.PADEL_PREMIUM4_EVIDENCE,JSON.stringify(report,null,2));
 console.log('PREMIUM4_AUTHENTIC_JOURNEY '+JSON.stringify(report));write();
},300_000);
