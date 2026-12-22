/** TEST-GO comparison: same authoritative trace for every isolated alternative.
 * Run node --import tsx scripts/economy-pilot/compare.ts [--json]
 * Nothing in this directory is imported by the game, no writes or save mutation.
 */
import assert from 'node:assert/strict';
import { PHASE2_V2, globalOrdinal, yieldAt, trainingBonus, effortRequirement } from '../../src/experimental/incrementalV02/economy';
import { archiveTier, archivePrice } from '../../src/experimental/bplus/archive';
import { projectHomeBudget, cumulativeHomeCosts, HOME_PILOT_LABEL, pilotTrainerYield } from './home';
import { pilotDistinctAchievements, pilotSponsorBonusCentsH, pilotEliteEntitledPP, pilotLateEntitledPP, pilotOriginalEliteCases, SPONSOR_PILOT_LABEL, ELITE_PILOT_LABEL, LATE_PILOT_LABEL } from './rewards';
import { traceCareer, CHECKPOINTS, BASE_SEED, type CareerTrace, type Habit, type TourPolicy } from './trace';
import {creditEffort,homeEffort,DEVELOPMENT_CAP} from '../../src/experimental/v10c/development';
import { fileURLToPath } from 'node:url';

export const ARMS=['baseline','home-price-only','home','sponsor','elite','late','combined'] as const;
export type Arm=typeof ARMS[number];
const enabled=(arm:Arm,l:'home'|'sponsor'|'elite'|'late')=>arm==='combined'||arm===l||(arm==='home-price-only'&&l==='home');
const HOURS_MS=3_600_000;
const HOME_SHARE_PERCENT=60;
const MAX_PP=216;
export function replay(trace:CareerTrace,arm:Arm){
 let gross=trace.initialCash, bonusCash=0, remainder=0, actualHomeFirst=1, passive=0;
 const guardedHome=enabled(arm,'home')&&arm!=='home-price-only';
 const drillAxes=['power','agility','control'] as const;
 let drills=trace.steps[0]!.before;const drillInitial={...drills.athlete.axes};
 let nextSponsorRate=0, elitePP=0,latePP=0;
 const out=[];
 let lastHome=1;const eliteAwardSets:number[]=[],lateAwardSets:number[]=[];
 for(const step of trace.steps){
   gross+=step.cashEarned;passive+=step.canonicalPassive;
   // Same collection every visit and exact existing 8h cap. No sponsor accrued from
   // the milestone before the result that earned it. Integral cents with remainder.
   const elapsed=Math.min(step.elapsedMs,PHASE2_V2.capHours*HOURS_MS);
   const numerator=nextSponsorRate*elapsed+remainder;
   bonusCash+=Math.floor(numerator/HOURS_MS);remainder=numerator%HOURS_MS;
   nextSponsorRate=enabled(arm,'sponsor')?pilotSponsorBonusCentsH(step.after):0;
   const eliteNext=enabled(arm,'elite')?pilotEliteEntitledPP(step.after):0;
   const lateNext=enabled(arm,'late')?pilotLateEntitledPP(step.after,step.xpAfter,step.qualifiedXp):0;
   assert(eliteNext>=elitePP&&lateNext>=latePP);
   if(eliteNext>elitePP)eliteAwardSets.push(step.n);
   if(lateNext>latePP)lateAwardSets.push(step.n);
   elitePP=eliteNext;latePP=lateNext;
   const budget=Math.floor((gross+bonusCash)*HOME_SHARE_PERCENT/100);
   const home=projectHomeBudget(PHASE2_V2,budget,enabled(arm,'home'));
   assert(home.totalSpentCents<=budget&&home.remainingCents>=0);
   const totalCash=gross+bonusCash-home.totalSpentCents;
   assert(totalCash>=Math.floor((gross+bonusCash)*(100-HOME_SHARE_PERCENT)/100));
   if(home.home>lastHome){lastHome=home.home;actualHomeFirst=step.n;}
   assert(elitePP+latePP<=MAX_PP);
   const yieldFor=(index:number)=>{const ord=globalOrdinal(PHASE2_V2,home.home-1,home.local[index]!);return guardedHome?pilotTrainerYield(PHASE2_V2,ord):yieldAt(PHASE2_V2,ord);};
   // Separate fixed legal drill opportunity every 6 sets, cycling primary axes.
   // Reads actual effort requirements and credit reducer; does not alter the matched sports trace.
   if(step.n%6===0){
     const axis=drillAxes[(step.n/6-1)%3]!,base=homeEffort(drills,axis);
     drills=creditEffort(drills,axis,base+trainingBonus(base,yieldFor(drillAxes.indexOf(axis))),
       {requirement:l=>effortRequirement(PHASE2_V2,l),bonus:()=>0});
     assert(drillAxes.every(a=>drills.athlete.axes[a]<=DEVELOPMENT_CAP));
   }
   if(CHECKPOINTS.includes(step.n as typeof CHECKPOINTS[number])){
     const tier=archiveTier(step.after.cleared);
     const currentCase=archivePrice(tier,{kind:'sport'});
     const combatYield=Math.max(...[0,1,2,3].map(yieldFor));
     out.push({seed:trace.seed,habit:trace.habit,policy:trace.policy,arm,sets:step.n,wins:step.after.wins,clubs:step.after.cleared,
       medal:step.after.arenaMedals?.length??0,mastery:step.after.arenaMastery?.length??0,
       elite:step.after.tour?.eliteCompleted??{styles:0,mastery:0},eliteCases:pilotOriginalEliteCases(step.after),
       distinct:pilotDistinctAchievements(step.after),level:step.level,sp:step.sp,qualifiedXp:step.qualifiedXp,
       home:home.home,trainingPurchases:home.purchases,homeReachedAt:actualHomeFirst,spentCents:home.totalSpentCents,
       cashCents:totalCash,baseGrossCents:gross,baselinePassiveCents:passive,extraSponsorCashCents:bonusCash,
       sponsorCentsH:step.sponsorCentsH+nextSponsorRate,audienceCentsH:step.audienceCentsH,
       maximumTrainingEffort10:10+trainingBonus(10,combatYield),drillOnlyRankGain:drillAxes.reduce((n,a)=>n+drills.athlete.axes[a]-drillInitial[a],0), // existing effort rule, NOT automatic stat grants
       basePP:step.baselinePpHalf/2,extraElitePP:elitePP,extraLatePP:latePP,
       eliteAwardSets:[...eliteAwardSets],lateAwardSets:[...lateAwardSets],extraCaseEquivalent:(elitePP+latePP)/currentCase,availableCasePrice:currentCase,
       owned:step.owned,cases:step.cases,paidCases:step.sportCases,mergeIIPlus:step.mergeIIPlus,outfits:step.outfits,
       // actual gross issued PP inferred from all legal paid sport case debits and final PP bank
       grossEarnedPP:step.after.archive!.cases.filter(c=>c.kind==='sport').reduce((sum,c)=>sum+archivePrice(c.tier,{kind:'sport'}),0)+step.baselinePpHalf/2,
     });
   }
 }
 return out;
}
export type Row=ReturnType<typeof replay>[number];
const quant=(xs:number[],q:number)=>[...xs].sort((a,b)=>a-b)[Math.floor((xs.length-1)*q)]!;
const summary=(rows:Row[])=>{
 const result=[];
 for(const policy of ['styles','mixed'] as const)for(const habit of ['active','returning'] as const)for(const sets of CHECKPOINTS)for(const arm of ARMS){
  const r=rows.filter(x=>x.policy===policy&&x.habit===habit&&x.sets===sets&&x.arm===arm);
  if(!r.length)continue;
  const metric=(key:keyof Row)=>{const x=r.map(v=>Number(v[key]));return [Math.min(...x),quant(x,.5),Math.max(...x)];};
  result.push({policy,habit,sets,arm,n:r.length,home:metric('home'),trainingPurchases:metric('trainingPurchases'),cashCents:metric('cashCents'),
    extraSponsorCashCents:metric('extraSponsorCashCents'),sponsorCentsH:metric('sponsorCentsH'),maximumTrainingEffort10:metric('maximumTrainingEffort10'),drillOnlyRankGain:metric('drillOnlyRankGain'),
    extraElitePP:metric('extraElitePP'),extraLatePP:metric('extraLatePP'),extraCaseEquivalent:metric('extraCaseEquivalent'),
    clubs:metric('clubs'),level:metric('level'),sp:metric('sp'),owned:metric('owned'),paidCases:metric('paidCases'),
    grossEarnedPP:metric('grossEarnedPP'),outfits:metric('outfits')});
 }
 return result;
};
export async function compare(){
 const rows:Row[]=[];
 const seeds=Array.from({length:3},(_,i)=>BASE_SEED+i);
 for(const seed of seeds)for(const habit of ['active','returning'] as Habit[])for(const policy of ['styles','mixed'] as TourPolicy[]){
   const t=await traceCareer(seed,habit,300,policy);
   const base=replay(t,'baseline');
   for(const a of ARMS){
     const r=replay(t,a);
     // In all shadow arms the earned sporting path, collectible draws and skill budget are exact matched controls.
     for(let i=0;i<r.length;i++){
       const c=r[i]!,b=base[i]!;
       for(const k of ['sets','wins','clubs','level','sp','owned','cases','paidCases','outfits','grossEarnedPP'] as const)assert.equal(c[k],b[k],k);
     }
     rows.push(...r);
   }
 }
 return {baseline:'8d6f48a0dd50ca7de42988236d64841e8f9ff73d',labels:[HOME_PILOT_LABEL,SPONSOR_PILOT_LABEL,ELITE_PILOT_LABEL,LATE_PILOT_LABEL],
  method:'12 canonical earned Quick-reducer traces (3 predeclared seeds × two visit schedules × two tour policies); 300 sets each, same trace for all seven arms. 60% collected Cash allocated to optional home upgrades; rest retained. Rejected home-price-only control retains old multiplicative yield. Guarded home uses linear growth after first 10 levels. Separate drill-only rank projection uses 1 legal short drill every 6 sets and exact effort credit, never feeding results back into match trace. Added PP is a shadow entitlement, not issued items. No simulated change to match results, actual effort training, existing save or economy.',
  entryCosts:{baseline:cumulativeHomeCosts(PHASE2_V2,false),home:cumulativeHomeCosts(PHASE2_V2,true)},rows,summary:summary(rows)};
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1])console.log(JSON.stringify(await compare(),null,2));
