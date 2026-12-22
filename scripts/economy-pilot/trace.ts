/** TEST only: one matched actual canonical Quick career trace; never a playable save,
 * no synthetic match, XP, item, financial or reward grant. Existing authority is reused.
 * The counterfactual models spend shadow cash and separately count proposed PP only. */
import assert from 'node:assert/strict';
import { incExtension, type IncSave } from '../../src/experimental/incrementalV02/extension';
import { audienceCentsH, sponsorCentsH, type IncState } from '../../src/experimental/incrementalV02/state';
import { MemoryAuthority } from '../../src/experimental/liveSettlement/authority';
import { CandidateCareer } from '../../src/experimental/liveSettlement/candidateCareer';
import { creditSet, athleteLevel, earnedSp, allocate, availableSp } from '../../src/lib/legacies/progression';
import { archiveModel, archiveTier, archivePurchaseAllowed, buyArchiveCase, equipArchiveModel, validArchive } from '../../src/experimental/bplus/archive';
import { masteryCopies, masteryLevel } from '../../src/experimental/bplus/equipmentMastery';
import { describeAlphaRarityOutfits } from '../../src/experimental/bplus/alphaOutfits';
import { advanceDelta, canPlayChampion, improveDeltaAxis, lockDeltaTactic, prepareDeltaMatch, settleDeltaMatch, deltaTourUnlocked, deltaEliteUnlocked, startDeltaTour, cancelDeltaTour, deltaTourAllowedPlans, DELTA_ARENA_EVENTS, type DeltaState, type DeltaArenaEvent } from '../../src/experimental/w19/deltaEngine';
import type { MatchPlan } from '../../src/core/match/rallyTrace';
import { FRONTIERS } from '../../src/experimental/w181/idleBattlerEngine';

export const BASE_SEED=1796800400000;
export const CHECKPOINTS=[30,100,300] as const;
export type Habit='active'|'returning';
export type TourPolicy='styles'|'mixed';
const ext=incExtension('phase2-200',2);
const options={integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,techniqueMastery:true,athleteDevelopment:3 as const};
const axes=['power','agility','control'] as const;
const plans=['balanced','net_pressure','patient_defense'] as const;
export interface TraceStep {
 n:number; before:DeltaState; after:DeltaState; xpBefore:number; xpAfter:number; qualifiedXp:number; level:number; sp:number;
 cashEarned:number; elapsedMs:number; canonicalPassive:number; fans:number; sponsorCentsH:number; audienceCentsH:number;
 baselinePpHalf:number; owned:number; cases:number; sportCases:number; mergeIIPlus:number; outfits:number; won:boolean;
}
export interface CareerTrace {seed:number;habit:Habit;policy:TourPolicy;initialCash:number;steps:TraceStep[];}
export async function traceCareer(seed:number,habit:Habit,horizon=300,policy:TourPolicy='styles'):Promise<CareerTrace> {
 const authority=new MemoryAuthority();
 const career=new CandidateCareer(authority,true,true,ext,true,false,options);
 let save=(await career.open(seed)).save as IncSave;
 const initialCash=save.delta.athlete.economy.cashCents;
 const steps:TraceStep[]=[];
 let qualifiedXp=0, attemptsInTour=0, tourStarts=0;
 for(let n=1;n<=horizon;n++){
   const previous=save.delta, xpBefore=save.rpg!.xp;
   // Ordinary visits: five minutes per set, returning arm also uses the existing eight-hour
   // offline credit window exactly once every 12 sets. No faster timer, no paid skip.
   const elapsedMs=5*60_000+(habit==='returning'&&n>1&&(n-1)%12===0?8*3600_000:0);
   save=ext.reconcile({...save,delta:advanceDelta(previous,previous.clockMs+elapsedMs,1,false,{autoCollect:false})}) as IncSave;
   const beforeCollect=save.delta.athlete.economy.cashCents;
   save=(ext.act(save,{op:'collect'})??save) as IncSave;
   const canonicalPassive=save.delta.athlete.economy.cashCents-beforeCollect;
   let d=save.delta,rpg=save.rpg!;
   // Reuse existing legal progression and champion-first policy, with no result searching.
   // The legacy Delta improvement is earned via ordinary XP and is the same rule as the prior benchmark.
   const axis=axes[(n-1)%axes.length]!;
   for(const a of [axis,...axes.filter(x=>x!==axis)]) d=improveDeltaAxis(d,a);
   if(availableSp(rpg)>0)rpg=allocate(rpg,axis);
   if(d.tour?.active&&attemptsInTour>=16&&policy==='mixed'){d=cancelDeltaTour(d);attemptsInTour=0;}
   if(d.cleared===FRONTIERS.length && deltaTourUnlocked(d)&&!d.tour?.active){
     // Predeclared varied policy; every other tour attempts mastery, up to sixteen
     // sets before falling back. No reroll, no result manipulation.
     const format=policy==='mixed' && tourStarts%2===1?'mastery':'styles';
     d=startDeltaTour(d,format,deltaEliteUnlocked(d));if(d.tour?.active){tourStarts++;attemptsInTour=0;}
   }
   let champion=canPlayChampion(d),event:DeltaArenaEvent|undefined,plan:MatchPlan=plans[(n-1)%plans.length]!;
   if(champion && d.cleared===FRONTIERS.length){
     const active=d.tour?.active;
     event=active?DELTA_ARENA_EVENTS.find(e=>!active.rounds.some(r=>r.event===e)):
       DELTA_ARENA_EVENTS.find(e=>!d.arenaMedals?.includes(e))??DELTA_ARENA_EVENTS[(n-1)%DELTA_ARENA_EVENTS.length];
     if(active&&event)plan=active.format==='mastery'?
       (event==='glass'?'patient_defense':event==='overhead'?'net_pressure':'balanced'):
       deltaTourAllowedPlans(d.tour!,event)[0]??plan;
   }
   // Never descend to weaker club, force a victory, or choose a seed/outcome after preview.
   const prepared=prepareDeltaMatch(d,champion,plan,event,Boolean(event&&d.tour?.active?.elite));
   assert(prepared.draft,'failed to prepare legal match');
   const settled=settleDeltaMatch(lockDeltaTactic(prepared,plan),plan,true);
   assert.equal(settled.matchSeq,n,'canonical match credit exactly once');
   assert.equal(settleDeltaMatch(settled,plan),settled,'already settled match cannot award');
   const won=settled.wins>d.wins;
   if(d.tour?.active)attemptsInTour++;
   if((settled.archive?.eligibleSets??0)>(d.archive?.eligibleSets??0))qualifiedXp+=won?12:10;
   rpg=creditSet(rpg,{id:'quick:'+n,won});
   assert.equal(creditSet(rpg,{id:'quick:'+n,won}),rpg,'duplicate XP credit');
   d=settled;
   const tier=archiveTier(d.cleared);
   if(archivePurchaseAllowed(d,tier,{kind:'sport'},d.archive!.revision))
     d=buyArchiveCase(d,tier,{kind:'sport'},d.archive!.revision);
   // Equip strongest currently owned item by existing model's total stat bonus,
   // not a forged grant. This is a repeatable automated policy, not a player decision model.
   const value=(id:Parameters<typeof archiveModel>[0])=>Object.values(archiveModel(id).bonus).reduce((a,b)=>a+b,0);
   for(const id of d.archive!.owned) {
     const worn=d.archive!.equipped[archiveModel(id).slot];
     if(!worn||value(id)>value(worn))d=equipArchiveModel(d,id,d.archive!.revision);
   }
   save=ext.reconcile({...save,delta:d,rpg,result:{source:'canonical'}}) as IncSave;
   const inc=save.inc as IncState; assert(inc);
   assert.equal(save.delta.matchSeq,rpg.sets);
   const after=save.delta, cashEarned=after.athlete.economy.cashCents-previous.athlete.economy.cashCents;
   assert(cashEarned>=0,'trace must not contain shadow spends or unsupported grants');
   const arc=after.archive!;
   if(CHECKPOINTS.includes(n as typeof CHECKPOINTS[number])) assert(validArchive(after),'actual archive invalid');
   steps.push({n,before:previous,after,xpBefore,xpAfter:rpg.xp,qualifiedXp,level:athleteLevel(rpg),sp:earnedSp(rpg),
     cashEarned,elapsedMs,canonicalPassive,fans:inc.fans,sponsorCentsH:sponsorCentsH(after),audienceCentsH:audienceCentsH(inc),
     baselinePpHalf:arc.ppHalf,owned:arc.owned.length,cases:arc.cases.length,sportCases:arc.cases.filter(c=>c.kind==='sport').length,
     mergeIIPlus:[...masteryCopies(arc.cases).values()].filter(x=>masteryLevel(x)>1).length,
     outfits:describeAlphaRarityOutfits(arc).filter(o=>o.collected).length,won});
 }
 return {seed,habit,policy,initialCash,steps};
}
