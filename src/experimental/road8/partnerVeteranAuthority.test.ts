import {expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {CandidateCareer} from '../liveSettlement/candidateCareer';
import {MemoryAuthority} from '../liveSettlement/authority';
import {CANDIDATE_SLOT,encodeCandidate} from '../liveSettlement/candidateSave';
import {incExtension} from '../incrementalV02/extension';
import {preparedLiveSetup} from '../liveSettlement/deltaAdapter';
import {CONVERGENCE_SCALE,validStaminaCareerSetup} from '../livePractice/sportingSetup';
import {LiveMatchRecorder,verifyLiveRecord} from '../liveSettlement/record';
import {settleDeltaMatch} from '../w19/deltaEngine';
import {pairRecord} from '../../core/world/pairHistory';

const make=(a:MemoryAuthority,growth=false)=>new CandidateCareer(a,true,true,incExtension('phase2-200',2,'rpg3'),true,false,{
 integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,
 techniqueMastery:true,athleteDevelopment:3,clubRevisit:true,economyPilot:true,incremental3:true,a633Career:2,premiumJourney:3,controlJourney:true,visionLongTerm:7,
 ...(growth?{rankedRosterPolicy:2,partnerGrowthV1:1}:{}),
});
it('new growth is explicit and early profile unchanged',async()=>{
 const a=new MemoryAuthority(),g=make(a,true),fresh=await g.open(1796800400000);
 expect(fresh.save.premiumPartnerGrowthV1).toBeUndefined();
 expect(await g.write(fresh,{type:'prepare',args:[false,'balanced']})).toBe('applied');
 expect((await g.open()).save.delta.draft?.partnerGrowthV1).toBeUndefined();
 expect(()=>new CandidateCareer(new MemoryAuthority(),true,true,incExtension('phase2-200',2,'rpg3'),true,false,{partnerGrowthV1:1})).toThrow();
});
it.skipIf(!process.env.PADEL_PARTNER_VETERAN_CARRIER)('authenticated post-Crown history freezes partner growth, rejects old control, settles duplicate-safe and reloads signed result',async()=>{
 const raw=JSON.parse(readFileSync(process.env.PADEL_PARTNER_VETERAN_CARRIER!,'utf8')).row.payload;
 const a=new MemoryAuthority();await a.adopt(CANDIDATE_SLOT,raw);const g=make(a,true),before=await g.open();
 const old=make(a,false);expect((await old.open()).row.payload).toBe(raw);
 expect(before.save.premiumPartnerGrowthV1).toBeUndefined();
 // Arbitrary development callbacks cannot manufacture shared match wins in this TEST.
 expect(await g.write(before,{type:'develop',change:s=>({...s,athlete:{...s.athlete,story:{...s.athlete.story,pairHistory:{...s.athlete.story.pairHistory,partner_mateo:{played:129,wins:40,sessions:0}}}}})})).toBe('rejected');
 expect(await g.write(before,{type:'prepare',args:[false,'balanced',undefined,false,'Mia & Leo'],postCrownLive:true,revisitClub:0})).toBe('applied');
 const reserved=await g.open(),setup=preparedLiveSetup(reserved.save.delta,reserved.save.rpg!)!;
 const mark=setup.partnerGrowthV1!;
 expect(mark).toMatchObject({partnerId:'partner_mateo',played:129,wins:39,chemistry:100,axes:{power:15.5,agility:8.5,control:10}});
 expect(reserved.save.premiumPartnerGrowthV1).toBe(1);
 expect(setup.athletes[1]!.effective).toEqual(mark.axes);
 expect(settleDeltaMatch(reserved.save.delta,'balanced')).toBe(reserved.save.delta);
 expect(validStaminaCareerSetup({...setup,partnerGrowthV1:{...mark,played:999}},CONVERGENCE_SCALE)).toBe(false);
 expect(validStaminaCareerSetup({...setup,athletes:setup.athletes.map((a,i)=>i===1?{...a,effective:{...a.effective,control:1}}:a) as unknown as typeof setup.athletes},CONVERGENCE_SCALE)).toBe(false);
 await expect(old.open()).rejects.toThrow();
 const bad=new MemoryAuthority();const {premiumPartnerGrowthV1:_,...stripped}=reserved.save;
 await bad.adopt(CANDIDATE_SLOT,encodeCandidate(stripped));await expect(make(bad,true).open()).rejects.toThrow();
 const tampered=new MemoryAuthority();await tampered.adopt(CANDIDATE_SLOT,encodeCandidate({...reserved.save,delta:{...reserved.save.delta,draft:{...reserved.save.delta.draft!,partnerGrowthV1:{...mark,played:999}}}}));
 await expect(make(tampered,true).open()).rejects.toThrow();
 const rec=new LiveMatchRecorder(setup,CONVERGENCE_SCALE);
 while(!rec.finished){const p=rec.newPoint();while(!p.result&&rec.withinBudget(p))p.step(null);rec.complete(p);}
 const signed=rec.build();expect(verifyLiveRecord(signed).ok).toBe(true);
 expect(await g.write(reserved,{type:'checkpoint',checkpoint:rec.checkpoint(),finished:signed})).toBe('applied');
 const claims=await Promise.all([g.settle(signed,reserved.save.reservation!),g.settle(signed,reserved.save.reservation!)]);
 expect(claims.map(c=>c.status).sort()).toEqual(['applied','duplicate']);
 const reloaded=await make(a,true).open(),history=pairRecord(reloaded.save.delta.athlete,mark.partnerId);
 expect(history.played).toBe(mark.played+1);expect(history.wins).toBe(mark.wins+Number(signed.outcome.winner==='near'));
 expect(reloaded.save.result?.source==='live'&&reloaded.save.result.record.setup.partnerGrowthV1).toEqual(mark);
 expect(reloaded.save.delta.matchSeq).toBe(before.save.delta.matchSeq+1);
 await expect(old.open()).rejects.toThrow();
 if(process.env.PADEL_PARTNER_VETERAN_EVIDENCE)process.stdout.write('PARTNER_GROWTH_CONTROL '+JSON.stringify({seq:setup.seq,mark,outcome:signed.outcome,matchId:signed.matchId,claims:claims.map(c=>c.status)})+'\n');
},120000);
