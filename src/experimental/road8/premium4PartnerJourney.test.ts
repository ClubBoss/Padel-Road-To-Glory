import {expect,it} from 'vitest';
import {readFileSync,writeFileSync} from 'node:fs';
import {MemoryAuthority} from '../liveSettlement/authority';
import {CandidateCareer,canStartRankedCup,type CandidateAction} from '../liveSettlement/candidateCareer';
import {CANDIDATE_SLOT} from '../liveSettlement/candidateSave';
import {incExtension} from '../incrementalV02/extension';
import {preparedLiveSetup} from '../liveSettlement/deltaAdapter';
import {LiveMatchRecorder,verifyLiveRecord} from '../liveSettlement/record';
import {CONVERGENCE_SCALE} from '../livePractice/sportingSetup';
import {rankedCupBinding,type RankedCupTier} from '../longTerm/rankedCup';
import {veteranPartnerGrowth} from '../longTerm/partnerVeteranGrowth';

it.skipIf(!process.env.PADEL_PREMIUM4_PARTNER_CARRIER)('earned veteran partnership resumes real career, plays one qualified attempt per tier without outcome forcing',async()=>{
 const input=JSON.parse(readFileSync(process.env.PADEL_PREMIUM4_PARTNER_CARRIER!,'utf8'));
 const a=new MemoryAuthority();await a.adopt(CANDIDATE_SLOT,input.row.payload);
 const make=()=>new CandidateCareer(a,true,true,incExtension('phase2-200',2,'rpg3'),true,false,{
 integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,
 techniqueMastery:true,athleteDevelopment:3,clubRevisit:true,economyPilot:true,incremental3:true,a633Career:2,premiumJourney:3,controlJourney:true,visionLongTerm:7,rankedRosterPolicy:2,partnerGrowthV1:1});
 const g=make(),initial=await g.open();let s=initial;
 const claims=[...(input.claims??[])],legs:unknown[]=[],events:unknown[]=[];
 const expected=veteranPartnerGrowth(s.save.delta,s.save.delta.athlete.selectedPartnerId);
 expect(expected).toBeTruthy();expect(s.save.delta.matchSeq).toBe(129);expect(canStartRankedCup(s.save,'national',2)).toBe(false);
 const act=async(action:CandidateAction)=>{expect(await g.write(s,action),JSON.stringify(action)).toBe('applied');s=await g.open();};
 const output=process.env.PADEL_PREMIUM4_PARTNER_OUTPUT;
 const write=()=>{if(output)writeFileSync(output,JSON.stringify({row:s.row,claims}));};
 for(const tier of ['regional','national','world'] as RankedCupTier[]){
  if(!canStartRankedCup(s.save,tier,2))break;
  await act({type:'ranked-cup-start',tier});
  do{
   const binding=rankedCupBinding(s.save.rankedCupV1)!;
   const earned=veteranPartnerGrowth(s.save.delta,s.save.delta.athlete.selectedPartnerId);
   await act({type:'prepare-ranked-cup',ordinal:binding.ordinal,leg:binding.leg,plan:'balanced',courtSideV1:'right'});
   const setup=preparedLiveSetup(s.save.delta,s.save.rpg!)!;
   expect(setup.partnerGrowthV1).toEqual(earned);expect(setup.athletes[1]?.effective).toEqual(earned?.axes);
   const rec=new LiveMatchRecorder(setup,CONVERGENCE_SCALE);
   while(!rec.finished){const p=rec.newPoint();while(!p.result&&rec.withinBudget(p))p.step(null);rec.complete(p);}
   const record=rec.build();expect(verifyLiveRecord(record).ok).toBe(true);
   await act({type:'checkpoint',checkpoint:rec.checkpoint(),finished:record});
   const reservation=s.save.reservation!;
   expect((await g.settle(record,reservation)).status).toBe('applied');
   expect((await g.settle(record,reservation)).status).toBe('duplicate');
   claims.push(await a.claim(record.slot));s=await make().open();write();
   legs.push({tier,leg:binding.leg,rival:setup.rivalName,world:setup.worldCourtV1,partner:setup.partnerGrowthV1,outcome:record.outcome,seq:s.save.delta.matchSeq,matchId:record.matchId});
  }while(s.save.rankedCupV1?.active);
  const event=s.save.rankedCupV1!.completed.at(-1)!;
  const won=event.legs.length===2&&event.legs.every(l=>l.won);
  events.push({tier,ordinal:event.ordinal,won,legs:event.legs});
  if(!won)break;
 }
 expect(s.save.delta.titles).toBe(initial.save.delta.titles);
 expect(s.save.delta.matchSeq-initial.save.delta.matchSeq).toBe(claims.length-input.claims.length);
 const report={before:{seq:initial.save.delta.matchSeq,claims:input.claims.length,earnedPartner:expected},legs,events,after:{seq:s.save.delta.matchSeq,claims:claims.length,qualifiesNational:canStartRankedCup(s.save,'national',2),qualifiesWorld:canStartRankedCup(s.save,'world',2)}};
 if(process.env.PADEL_PREMIUM4_PARTNER_EVIDENCE)writeFileSync(process.env.PADEL_PREMIUM4_PARTNER_EVIDENCE,JSON.stringify(report,null,2));
 write();process.stdout.write('PREMIUM4_PARTNER_ACTUAL '+JSON.stringify(report)+'\n');
},300_000);
