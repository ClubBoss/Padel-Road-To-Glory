import {ratedWorldChoices} from '../../src/experimental/longTerm/ratedWorldChoices';
import {smoothQualified,SMOOTH_EARLY_COUNT} from '../../src/experimental/economyPilot/comparableEconomy';
/** Actual isolated runtime reducer / extension validation of the Owner GO pilot.
 * No personal data or browser save: fresh MemoryAuthority, legal earned Quick
 * traces with real incremental purchases/programs, plus exact checkpoint reload.
 * Unlike the offline shadow, actual purchased trainers, gear and redeemed PP
 * feed back into the next matched-policy sporting encounter.
 */
import { integerPoolPointsV7,rawKitPointsBalance,rawKitPointsV7 } from '../../src/experimental/bplus/integerRarityPoolV7';
import { kitItems,kitPoints } from '../../src/experimental/bplus/kitPoints';
import { clubReadiness,gearStrength } from '../../src/experimental/livingHome/demands';
import { dailyDay } from '../../src/experimental/careerWorld/daily';
import { taskPPForSet } from '../../src/experimental/careerWorld/taskPPTest';
import { crownCall } from '../../src/experimental/careerWorld/crown';
import { cupBeforeList, listDue, pairList } from '../../src/experimental/careerWorld/ladder';
import { bestCollectionTier } from '../../src/experimental/bplus/collectionPlan';
import { wingQuote } from '../../src/experimental/incrementalV02/state';
import { peakMastery } from '../../src/experimental/peakMastery/peakMastery';
import { cupTitles,nextProject,openChoice } from '../../src/experimental/careerReputation/model';
import assert from 'node:assert/strict';
import { mkdirSync,writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { incExtension,type IncSave } from '../../src/experimental/incrementalV02/extension';
import { audienceCentsH,configOf,hourCents,passiveCapacity,sponsorCentsH,validInc,trackLevel } from '../../src/experimental/incrementalV02/state';
import { TRACKS,globalOrdinal,price,tierCap,movePrice } from '../../src/experimental/incrementalV02/economy';
import { MemoryAuthority } from '../../src/experimental/liveSettlement/authority';
import { CandidateCareer,advanceCandidate,canStartRankedCup,canStartRankedWorld } from '../../src/experimental/liveSettlement/candidateCareer';
import { preparedLiveSetup } from '../../src/experimental/liveSettlement/deltaAdapter';
import { LiveMatchRecorder } from '../../src/experimental/liveSettlement/record';
import { CONVERGENCE_SCALE } from '../../src/experimental/livePractice/sportingSetup';
import { CANDIDATE_SLOT,encodeCandidate } from '../../src/experimental/liveSettlement/candidateSave';
import { creditSet, athleteLevel, earnedSp, allocate, availableSp, type RpgState } from '../../src/lib/legacies/progression';
import { grantDailyCase,archiveModel,archiveTier,archivePurchaseAllowed,buyArchiveCase,equipArchiveModel,validArchive,duplicateFocusEligible,upgradeTargetEligible,upgradeTargetState,commissionArchiveModel,commissionOptions,commissionPrice,type ModelId } from '../../src/experimental/bplus/archive';
import { masteryLevel } from '../../src/experimental/bplus/equipmentMastery';
import { claimedMasteryCopies,claimManualMerge,manualMergeProgress } from '../../src/experimental/bplus/manualMerge';
import { describeAlphaRarityOutfits } from '../../src/experimental/bplus/alphaOutfits';
import { canPlayChampion,improveDeltaAxis,lockDeltaTactic,prepareDeltaMatch,settleDeltaMatch,deltaTourUnlocked,deltaEliteUnlocked,startDeltaTour,cancelDeltaTour,deltaTourAllowedPlans,DELTA_ARENA_EVENTS,type DeltaArenaEvent } from '../../src/experimental/w19/deltaEngine';
import { drillOf,HOME_DRILLS,LIVING_AXES,livingLevel,type LivingAxis } from '../../src/experimental/livingHome/rules';
import { startHomeProgram } from '../../src/experimental/v10c/development';
import type { MatchPlan } from '../../src/core/match/rallyTrace';
import { FRONTIERS } from '../../src/experimental/w181/idleBattlerEngine';
import { pilotLateEntitledPP,pilotEliteEntitledPP,pilotSponsorBonusCentsH,pilotQualifiedXp,pilotRewardForSet } from '../../src/experimental/economyPilot/rewards';
import { BASE_SEED,CHECKPOINTS,type Habit,type TourPolicy } from './trace';
import { dealsOpen,HOME_THINGS,offers,thingOwned } from '../../src/experimental/careerWorld/life';
import { CUP_CHAIN } from '../../src/experimental/careerWorld/season';
import { rankedCupAccess,rankedCupBinding } from '../../src/experimental/longTerm/rankedCup';
import { rankedEventBinding } from '../../src/experimental/longTerm/rankedWorld';
import { queueSlots } from '../../src/experimental/careerWorld/queue';
import type { EconomyProfile } from '../../src/experimental/economyPilot/profileMarker';

export const careerOptions={...(process.env.REVIEW_PAGE_OPTIONS?{crownSeries:true,signedTrial:true}:{}),integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,techniqueMastery:true,athleteDevelopment:3 as const};
/** The one admitted Unified Premium + Career World TEST profile (`--unified-premium-career-world-v1`). */
const UNIFIED_WORLD={unifiedPremiumTestV1:1,unifiedCareerWorldV1:1,club4ChangeoverV1:1,racketRolesV1:1,rarityOverlapV1:1,worldDrawV1:1,regionalRotationV1:1,manualServiceCareer:6} as const;
/** false = ordinary, true = Premium Economy pilot, 'challenger' = conservative challenger profile. */
export type Profile=EconomyProfile;
/** The outcomes an isolated TEST adds to a fresh career. */
export type TestMarks=NonNullable<ConstructorParameters<typeof CandidateCareer>[6]>;
export const newGame=(authority:MemoryAuthority,pilot:Profile,duplicateFocus=false,cashCommission=false,upgradeTarget:0|1|2=0,premiumB=false,reputation=false,world=false,unified=false,living=false,season=false,rivalIdentity=false,adoptRivalIdentity=false,adoptLiving=false,v7=false,/** Isolated TEST marks, such as the rating and road TESTs. */marks:TestMarks={})=>new CandidateCareer(authority,true,true,unified?(v7?incExtension('phase2-200',2,pilot,true,true,true,false,true,false,true,false,true,true):incExtension('phase2-200',2,pilot,true,true,true,living,false,false,false,rivalIdentity,adoptRivalIdentity,adoptLiving)):incExtension('phase2-200',2,pilot,reputation,world),true,false,{...careerOptions,economyPilot:Boolean(pilot),economyChallenger:pilot==='challenger',incremental3:pilot==='rpg3',duplicateFocus,cashCommission,...(upgradeTarget?{upgradeTarget}:{}),...(premiumB?{a633Career:2 as const,clubRevisit:true,premiumJourney:3 as const,controlJourney:true,visionLongTerm:7 as const,rankedRosterPolicy:2 as const,partnerGrowthV1:1 as const}:{}),...(unified?UNIFIED_WORLD:{}),...(season?{clubSeasonV1:1 as const}:{}),...(v7?{...(marks.equipmentBalanceV1?{}:{rarityPoolFreshV1:1 as const}),taskRewardsFreshV1:1 as const}:{}),...marks});
const AXES=['power','agility','control'] as const;
const PLANS=['balanced','net_pressure','patient_defense'] as const;
const total=(v:Record<string,number>)=>Object.values(v).reduce((a,b)=>a+b,0);
/** Kernel steps played on court so far, for the length of a career in hours. */
export const courtClock={steps:0,points:0};
/** The ranked event the road leads to now, when it can be played in the next set. */
function roadEvent(s:IncSave):'league'|(typeof CUP_CHAIN)[number]|undefined{
 if(s.rankedCupV1?.active)return s.rankedCupV1.active.tier??'open';
 if(s.rankedWorldV1?.active)return 'league';
 const titles=cupTitles(s.rankedCupV1),next=CUP_CHAIN.find(t=>!titles[t]);
 if(next&&canStartRankedCup(s,next))return next;
 return (!next||rankedCupAccess(s.delta,s.rankedWorldV1).ready===false&&!s.rankedWorldV1?.completed.some(e=>e.legs.some(l=>l.won)))&&canStartRankedWorld(s)?'league':undefined;
}
/** Living Home TEST: a rested athlete starts the exercise of the weakest attribute, and changes a running one only when it is two levels ahead. */
function trainWeakest(ext:ReturnType<typeof incExtension>,save:IncSave):IncSave{
 const now=drillOf(save.delta.livingV1!.now?.drill)?.axes[0],at=(a:LivingAxis)=>livingLevel(save.delta,a),weakest=LIVING_AXES.reduce((a,b)=>at(b)<at(a)?b:a);
 if(save.delta.draft||now&&at(now)<at(weakest)+2)return save;
 return ext.act(save,{op:'home-train',drill:HOME_DRILLS.find(d=>d.axes[0]===weakest&&d.axes.length===1)!.id}) as IncSave|null??save;
}
/** How a career of the road to the Crown TEST is played, and what is told about each of its sets. */
export type PreCrownPlay=Readonly<{marks:TestMarks;
 /** The tactic for a pair of this style, chosen as a person does from the scouting: prepare, read, discard, prepare. */ plan?:(far:string)=>MatchPlan;
 /** Spends skill points and lessons between sets. */ perks:(rpg:RpgState,n:number,save:IncSave)=>RpgState;
 /** The event to enter when none is open, or a club pair for an ordinary set instead. */ enter:(save:IncSave)=>'open'|'title'|Readonly<{pair:string}|{pairId:string}>;
 note:(row:{n:number;/** Absent for an ordinary set. */mark?:NonNullable<IncSave['delta']['draft']>['roadGameV1'];won:boolean;plan:MatchPlan;setup:NonNullable<ReturnType<typeof preparedLiveSetup>>;save:IncSave})=>void}>;
export type SnapshotCallback=(save:IncSave,n:number,authority:MemoryAuthority)=>Promise<void>|void;

export async function playCareer(seed:number,habit:Habit,pilot:Profile,horizon=300,policy:TourPolicy='mixed',callback?:SnapshotCallback,marks:readonly number[]=[],share=.6,cases:'top'|'collector'|'commission'='top',fixedFocus?:'control'|'test',commissionControl=false,upgrade:0|1|2=0,premiumB=false,deferCases=false,
 /** Career Reputation TEST. `pick` chooses habits (0 train, 1 profile), `clips` publishes one clip per visit in either profile. */
 life:{comparable?:boolean;reputation?:boolean;pick?:0|1;projects?:boolean;clips?:boolean;
  /** Career World TEST; `queue` fills every earned drill place on each drill visit. */ world?:boolean;queue?:boolean;/** Signs a sponsor contract whenever one is offered and buys things for the home from idle Cash. */ life?:boolean;
  /** The fresh single-drill Unified Premium Career World; needs `premiumB`, `reputation` and `world`. */ unified?:boolean;
  /** Quick as Career World plays it: the prepared court set by Auto, settled and paid by the Live path. */ court?:boolean;/** Plays a call for the Crown as soon as the pair is here; needs `court`. */ crown?:boolean;
  /** Walks the road after the Crown as fast as it opens: medals, ranked cups and the World League, without tours; needs `court` and `crown`. */ road?:boolean;/** With `road`: plays Arena tours while no event of the road is open, as a person does. */ tours?:boolean;/** With `road`: a pair that has come is played before the next event is entered, as the button on Home has it. */ callsFirst?:boolean;
  /** After the Crown the ordinary set is the next pair of the list, as Match has it; needs `court` and `crown`. */ list?:boolean;
  /** Rival identity TEST; needs `unified`. */ rivalIdentity?:boolean;
  /** The home rules; needs `unified`. A person trains the weakest attribute, wears the strongest kit and buys cases unless told not to. */ living?:Readonly<{train?:false;gear?:false}>;
  /** With `living`: the home rules as a new ordinary career has them, not as the separate trial. */ main?:boolean;
  /** Explicit QA-only fresh ordinary V7 profile, with the real release's adopted Home/weekly/rival/streak/task markers. Uses one coherent seed-based calendar. */ v7?:boolean;
  /** A new career with daily cases and the club rating; the number is how many sets are played in a day. */ season?:number;/** Leaves every upgrade by hand untaken. */ hoard?:boolean;
  /** A saved career to go on from instead of a new one. */ start?:string;/** Road to the Crown TEST: walks its brackets to the Crown; needs `v7`. */ preCrown?:PreCrownPlay;/** Sees every prepared court set before it is played. */ onSet?:(setup:NonNullable<ReturnType<typeof preparedLiveSetup>>,n:number)=>void;
  /** With `start` after the road TEST: its marks, how points are spent, and what each set after the Crown was. */ testMarks?:TestMarks;perks?:PreCrownPlay['perks'];
  after?:(row:{n:number;won:boolean;kind:'list'|'call'|'road'|'arena'|'ordinary';event?:string;setup:NonNullable<ReturnType<typeof preparedLiveSetup>>;save:IncSave})=>void}={}){
 let preferred:ModelId|undefined;
 const v7=life.v7===true;
 if(v7)assert(pilot==='rpg3'&&premiumB&&life.unified&&life.main&&life.living&&life.court&&life.season&&Number.isSafeInteger(life.season)&&life.season>0&&!life.rivalIdentity&&!fixedFocus&&!commissionControl&&cases!=='commission','V7 pace requires the ordinary Live release profile; no trial/commission/focus');
 const courtStarted={...courtClock},met=new Set<string>();
 let playedSetup:NonNullable<ReturnType<typeof preparedLiveSetup>>|undefined;
 const reputation=Boolean(life.reputation),world=Boolean(life.world),unified=Boolean(life.unified),living=life.living,main=Boolean(life.main),trial=Boolean(living)&&!main,rivalIdentity=Boolean(life.rivalIdentity),ext=unified?(v7?incExtension('phase2-200',2,pilot,true,true,true,false,true,false,true,false,true,true):incExtension('phase2-200',2,pilot,true,true,true,trial,false,false,false,rivalIdentity,false,main)):incExtension('phase2-200',2,pilot,reputation,world);
 const preCrown=life.preCrown;
 const comparable=life.comparable===true;
 const comparablePick=(s:IncSave):string=>{
   const options=ratedWorldChoices(s);
   assert(options?.available&&options.recommendedId,'No genuinely available comparable pair at '+s.ratingV1?.rating+' set '+s.delta.matchSeq);
   const chosen=options.pairs.find(p=>p.id===options.recommendedId);
   assert(chosen&&Math.abs(chosen.reference-s.ratingV1!.rating)<=100,'Comparable choice is outside the authorized band');
   return chosen.id;
 };
 const comparableCup=(s:IncSave):ReturnType<typeof roadEvent>=>{
   if(s.rankedCupV1?.active)return s.rankedCupV1.active.tier??'open';
   const next=CUP_CHAIN.find(t=>!cupTitles(s.rankedCupV1)[t]);
   const last=s.rankedCupV1?.completed.at(-1);
   if(last&&last.legs.some(l=>!l.won)&&s.delta.matchSeq-last.legs.at(-1)!.seq<3)return;
   return next&&canStartRankedCup(s,next)?next:undefined;
 };
 const nextEvent=(s:IncSave)=>comparable?comparableCup(s):roadEvent(s);
 if(preCrown)assert(v7&&!life.road&&!life.crown&&!life.list,'the road TEST is walked by a fresh V7 career, to the Crown');
 const game=(authority:MemoryAuthority)=>newGame(authority,pilot,fixedFocus==='test',(cases==='commission'||commissionControl),upgrade,premiumB,reputation,world,unified,trial,Boolean(life.season),rivalIdentity,false,main,v7,preCrown?.marks??life.testMarks);
 let playedMark:NonNullable<IncSave['delta']['draft']>['roadGameV1'],playedPlan:MatchPlan='balanced';
 let save=(await game(new MemoryAuthority()).open(seed)).save as IncSave;
 if(life.start){const authority=new MemoryAuthority();await authority.adopt(CANDIDATE_SLOT,life.start);save=(await game(authority).open(seed)).save as IncSave;}
 /** The 108-model balance (equipment TEST and Unified Alpha) has its own item points. */
 const balance=save.delta.archive?.equipmentBalanceV1===1;
 if(v7){if(!balance)assert.equal(save.rarityPoolEnrolledV1,1);assert.equal(save.delta.archive?.rarityPoolV1,7);assert.equal(save.delta.livingEnrolledV1,1);assert.equal(save.delta.rivalIdentityEnrolledV1,1);assert.equal(save.inc?.world?.returnStreakEnrolledV1,1);assert(save.inc?.world?.weeklyActivityV1);if(!life.start)assert(save.delta.archive?.taskPPV1);}
 const first=save.delta.matchSeq+1;
 let dealCents=0,attemptsInTour=0,tourStarts=0,drills=0,maxBank=0,passiveCollected=0,eligibleRpgXp=life.start?pilotQualifiedXp(save.delta):0;
 const rows=[];
 const advance=(s:IncSave,ms:number):IncSave=>{
   const next=advanceCandidate(s,s.delta.clockMs+ms,ext.progression?.(s));
   return ext.reconcile(ext.advanced(s,next)) as IncSave;
 };
 const onCourt=async(s:IncSave,champion:boolean,plan:MatchPlan,event?:DeltaArenaEvent,call?:string,road?:ReturnType<typeof roadEvent>):Promise<IncSave>=>{
   const d=s.delta,authority=new MemoryAuthority();await authority.adopt(CANDIDATE_SLOT,encodeCandidate(s));
   const career=game(authority);let start=await career.open(seed);
   const go=async(action:Parameters<typeof career.writeSnapshot>[1])=>{const x=await career.writeSnapshot(start,action);assert(x.status==='applied',`${JSON.stringify(action)}: ${x.status}`);start=x.snapshot;};
   if(road&&!s.rankedCupV1?.active&&!s.rankedWorldV1?.active)await go(road==='league'?{type:'ranked-world-start'}:{type:'ranked-cup-start',tier:road});
   const bound=road?rankedEventBinding(start.save.rankedWorldV1)??rankedCupBinding(start.save.rankedCupV1):undefined;
   const late=d.cleared===FRONTIERS.length,elite=Boolean(event&&d.tour?.active?.elite),name=prepareDeltaMatch(d,champion,plan,event,elite).draft?.rivalName;
   const bracket=async()=>{
     const wish=start.save.delta.roadV1!.active?undefined:preCrown!.enter(start.save as IncSave),pair=typeof wish==='object'&&'pair' in wish?wish.pair:undefined,pairId=typeof wish==='object'&&'pairId' in wish?wish.pairId:undefined;
     if(wish&&typeof wish!=='object')await go({type:'road-enter',event:wish});
     const set=async(tactic:MatchPlan)=>{await go(pairId?{type:'prepare-rated-world',pairId,plan:tactic}:pair?{type:'prepare',args:[false,tactic,undefined,false,pair]}:{type:'prepare',road:true,args:[false,tactic]});return preparedLiveSetup(start.save.delta,start.save.rpg)!;};
     const first=await set(plan),wanted=preCrown!.plan?.(first.styles.far)??plan;
     if(wanted!==plan){await go({type:'discard'});await set(wanted);}
     playedMark=start.save.delta.draft!.roadGameV1;playedPlan=wanted;
     await go({type:'rated-start',reservation:start.save.reservation!});
     return {status:'applied' as const,snapshot:start};
   };
   const ready=preCrown?await bracket():await career.writeSnapshot(start,bound?{type:road==='league'?'prepare-ranked-world':'prepare-ranked-cup',ordinal:bound.ordinal,leg:bound.leg,plan}:comparable?{type:'prepare-rated-world',pairId:comparablePick(start.save as IncSave),plan}:event?{type:'prepare',args:[true,plan,event,elite,undefined],lateLive:true}
     :late?{type:'prepare',...(call?{crownCall:true as const}:{}),args:[false,plan,undefined,false,call??name],postCrownLive:true,...(d.tour?.active?{lateLive:true as const}:{})}:{type:'prepare',args:[champion,plan,undefined,false]});
   assert(ready.status==='applied',`court set ${d.matchSeq+1} ${champion} ${event} ${name}: ${ready.status}`);
   // A rated career marks the set as started before it keeps a point of it, as the Match screen does.
   if(!preCrown&&ready.snapshot.save.ratingV1){start=ready.snapshot;await go({type:'rated-start',reservation:start.save.reservation!});Object.assign(ready,{snapshot:start});}
   const setup=preparedLiveSetup(ready.snapshot.save.delta,ready.snapshot.save.rpg);assert(setup,'no court set');playedSetup=setup;life.onSet?.(setup,d.matchSeq+1);
   const set=new LiveMatchRecorder(setup,CONVERGENCE_SCALE);
   while(!set.finished){const p=set.newPoint();while(!p.result&&set.withinBudget(p)){p.step(null,null);courtClock.steps++;}courtClock.points++;set.complete(p);}
   const record=set.build(),reservation=ready.snapshot.save.reservation!;
   assert.equal(await career.write(ready.snapshot,{type:'checkpoint',checkpoint:set.checkpoint(),finished:record}),'applied');
   // The cases of the day count the same simulated days as the Quick path, not the one day the script runs in.
   const done=await career.settle(record,reservation,v7?d.clockMs:life.season?(1+Math.floor(d.matchSeq/life.season))*86_400_000:undefined);assert(done.status==='applied',`court settle ${done.status}`);
   return (await career.open(seed)).save as IncSave;
 };
 const invest=(s:IncSave):IncSave=>{
   let x=s;
   // 60% of all collected and match-earned Cash inclusive of actual prior home spend.
   // Deterministic lowest-level next trainer; no invented budget, no hidden non-home spend.
   const budget=Math.floor((x.delta.athlete.economy.cashCents+x.inc!.spentCents)*share)-x.inc!.spentCents;
   let remaining=budget;
   while(remaining>0){
     const inc=x.inc!,cfg=configOf(inc),cap=tierCap(cfg,inc.tier);
     const track=TRACKS.filter(k=>inc.local[k]<cap).sort((a,b)=>inc.local[a]-inc.local[b])[0];
     if(track!==undefined){
       const p=price(cfg,globalOrdinal(cfg,inc.tier,inc.local[track]));if(p>remaining)break;
       const next=ext.act(x,{op:'buy',track,count:1}) as IncSave|null;assert(next,'legal quoted trainer rejected');
       assert.equal(x.delta.athlete.economy.cashCents-next.delta.athlete.economy.cashCents,p);
       remaining-=p;x=next;
     }else{
       // At the completed final home the 3.0 profile may build its optional Legacy Wings with the same budget.
       const wing=wingQuote(inc);
       if(wing!==null){if(wing>remaining)break;const next=ext.act(x,{op:'wing'}) as IncSave|null;assert(next,'legal quoted wing rejected');
         assert.equal(x.delta.athlete.economy.cashCents-next.delta.athlete.economy.cashCents,wing);remaining-=wing;x=next;continue;}
       const p=movePrice(cfg,inc.tier);if(p===null||p>remaining)break;
       const next=ext.act(x,{op:'move'}) as IncSave|null;assert(next,'legal quoted move rejected');
       assert.equal(x.delta.athlete.economy.cashCents-next.delta.athlete.economy.cashCents,p);
       remaining-=p;x=next;
     }
   }
   assert(x.delta.athlete.economy.cashCents>=0);
   return x;
 };
 for(let n=first;n<=horizon;n++){
   // Between the matches of a ranked event the athlete, the gear and the home stay as they entered it.
   const beforeLoop=save;
   const entered=Boolean(save.rankedCupV1?.active||save.rankedWorldV1?.active);
   // Real epoch dates, same reporting day for cases/tasks/streaks. Previous profiles retain their historical benchmark clock.
   // The returning policy starts a new simulated day on the chosen sets/day boundary.
   const dayStart=v7?seed+Math.floor((n-1)/life.season!)*86_400_000:0;
   if(v7&&dayStart>save.delta.clockMs)save=advance(save,dayStart-save.delta.clockMs);
   const elapsed=5*60_000+Number(!v7&&habit==='returning'&&n>1&&(n-1)%12===0)*8*3600_000;
   // Start a lawful short drill on every sixth visit; same opportunity both profiles.
   if(living){if(living.train!==false)save=trainWeakest(ext,advance(save,40_000));}
   else if(n%6===0&&!entered){
     const axis=AXES[(n/6-1)%3]!,next=startHomeProgram(save.delta,axis);
     if(next!==save.delta){drills++;save={...save,delta:next};}
     const slots=life.queue?queueSlots(save.inc!.tier):0;
     if(slots&&save.delta.development?.home){const queued=ext.act(save,{op:'world-queue',queue:Array.from({length:slots},(_,i)=>[AXES[(n/6+i)%3]!,1])}) as IncSave|null;assert(queued,'earned drill queue rejected');save=queued;}
   }
   save=advance(save,elapsed);
   if(comparable&&save.delta.archive?.comparableEconomyV1?.v===3)assert(!(save.delta.livingV1?.now&&save.inc?.content),'Concurrent active home activities');
   const bank=save.inc!.bankCents;
   assert(bank<=passiveCapacity(save.inc!,save.delta),'bank over cap');
   maxBank=Math.max(maxBank,bank);
   const collected=ext.act(save,{op:'collect'}) as IncSave|null;
   if(collected){
     passiveCollected+=collected.delta.athlete.economy.cashCents-save.delta.athlete.economy.cashCents;
     save=collected;assert.equal(ext.act(save,{op:'collect'}),null,'double collection');
   }
   if(life.clips&&!save.inc!.content){const clip=ext.act(save,{op:'content'}) as IncSave|null;if(clip)save=clip;}
   for(let choice=openChoice(save.inc!.career);choice;choice=openChoice(save.inc!.career)){
     const next=ext.act(save,{op:'career-perk',id:choice[life.pick??0].id}) as IncSave|null;assert(next,'open career choice rejected');save=ext.reconcile(next) as IncSave;
   }
   // A gift is bought only from Cash the home budget leaves idle.
   const gift=life.projects?nextProject(save.delta,save.inc!.career):undefined;
   if(!entered&&gift?.open&&gift.cents<=save.delta.athlete.economy.cashCents*.8){
     const next=ext.act(save,{op:'career-project',number:gift.number}) as IncSave|null;assert(next,'open club project rejected');save=ext.reconcile(next) as IncSave;
   }
   if(!entered&&life.life&&dealsOpen(save.delta)){
     // The bot plays its plans in turn and never bends them to a contract, so a player who does keeps more of them.
     if(save.inc!.world!.deals?.now?.end){const next=ext.act(save,{op:'world-deal',brand:null}) as IncSave|null;assert(next,'ended contract rejected');dealCents+=next.delta.athlete.economy.cashCents-save.delta.athlete.economy.cashCents;save=ext.reconcile(next) as IncSave;assert.equal(ext.act(save,{op:'world-deal',brand:null}),null,'double contract pay');}
     const pick=offers(save.delta,save.inc!.world!.deals,hourCents(save.inc!,save.delta))[n%3];
     if(pick){const next=ext.act(save,{op:'world-deal',brand:pick.brand.id}) as IncSave|null;assert(next,'open contract rejected');save=ext.reconcile(next) as IncSave;}
     const thing=HOME_THINGS.filter(t=>!t.from&&!thingOwned(t,save.inc!.world!.things,save.inc!.world!.deals)).sort((a,b)=>a.cents-b.cents)[0];
     if(thing&&thing.cents<=save.delta.athlete.economy.cashCents*.4){const next=ext.act(save,{op:'world-thing',id:thing.id}) as IncSave|null;assert(next,'open thing rejected');save=ext.reconcile(next) as IncSave;}
   }
   if(!entered)save=invest(save);
   let d=save.delta,rpg=save.rpg!;
   const axis=AXES[(n-1)%AXES.length]!;
   if(!entered)for(const a of [axis,...AXES.filter(x=>x!==axis)]) d=improveDeltaAxis(d,a);
   const perks=preCrown?.perks??life.perks;
   if(perks)rpg=perks(rpg,n,{...save,delta:d});else if(!entered&&availableSp(rpg)>0)rpg=allocate(rpg,axis);
   if(d.tour?.active&&attemptsInTour>=16&&policy==='mixed'){d=cancelDeltaTour(d);attemptsInTour=0;}
   if(!comparable&&(!life.road||life.tours&&!entered&&!nextEvent({...save,delta:d,rpg}))&&d.cleared===FRONTIERS.length&&deltaTourUnlocked(d)&&!d.tour?.active){
     const format=policy==='mixed'&&tourStarts%2===1?'mastery':'styles';
     d=startDeltaTour(d,format,deltaEliteUnlocked(d));if(d.tour?.active){tourStarts++;attemptsInTour=0;}
   }
   const champion=canPlayChampion(d),preClub=v7?clubReadiness(d):undefined;
   let event:DeltaArenaEvent|undefined,plan:MatchPlan=PLANS[(n-1)%PLANS.length]!;
   if(champion&&d.cleared===FRONTIERS.length){
     const active=d.tour?.active;
     event=active?DELTA_ARENA_EVENTS.find(e=>!active.rounds.some(r=>r.event===e)):
       DELTA_ARENA_EVENTS.find(e=>!d.arenaMedals?.includes(e))??DELTA_ARENA_EVENTS[(n-1)%DELTA_ARENA_EVENTS.length];
     if(active&&event)plan=active.format==='mastery'?(event==='glass'?'patient_defense':event==='overhead'?'net_pressure':'balanced'):deltaTourAllowedPlans(d.tour!,event)[0]??plan;
   }
   const visitor=!comparable&&life.crown&&(life.callsFirst&&!entered||!life.road||!nextEvent({...save,delta:d,rpg}))?crownCall(d,save.inc!.world):undefined,due=visitor?.wait===0?visitor.pair.name:undefined;
   let road=life.road&&!due&&d.cleared===FRONTIERS.length?nextEvent({...save,delta:d,rpg}):undefined;
   // Winning Division I is the end of the road: a measured career (`list` given either way) does not go on entering the League.
   if(road==='league'&&life.list!==undefined&&!save.rankedWorldV1?.active&&save.inc!.world!.titles.some(t=>t[0]==='league-1'))road=undefined;
   if(due||road)event=undefined;
   const row=!comparable&&life.list&&!due&&!road&&!(champion&&cupBeforeList(d))?listDue(d,save.inc!.world):undefined,listed=row?.pair.name;
   // A later round counts only a plan that has not beaten them yet, so the player takes one.
   if(row){event=undefined;if(row.round>1)plan=PLANS.find(p=>!row.won.includes(p))??plan;}
   let settled:typeof d;
   if(life.court){save=await onCourt({...save,delta:d,rpg},champion&&!due&&!road&&!listed,plan,event,due??listed,road);settled=save.delta;rpg=save.rpg!;}else{
   const prep=lockDeltaTactic(prepareDeltaMatch(d,champion,plan,event,Boolean(event&&d.tour?.active?.elite)),plan);
   assert(prep.draft);
   settled=settleDeltaMatch(prep,plan,true);
   assert.equal(settled.matchSeq,n);assert.equal(settleDeltaMatch(settled,plan),settled);
   }
   assert.equal(settled.matchSeq,n);
   const won=settled.wins>d.wins;
   if(d.tour?.active&&!due)attemptsInTour++;
   if(comparable){
     const smooth=settled.archive!.comparableEconomyV1,prev=d.archive!.comparableEconomyV1;
     assert(smooth&&prev&&smooth.receipts.length===prev.receipts.length+1,'Smooth receipt must advance exactly once');
     const prior=smoothQualified(prev.receipts,d.archive!.economyPilotHistory!.wins,prev.v),latest=smooth.receipts.at(-1)!;
     if(prev.v>=2){assert(smooth.v===prev.v&&smooth.carryQuarter===0&&eligibleRpgXp===0,'Explicit-only profile cannot issue match-count qualified XP');}
     else if(latest.mark!=='none')eligibleRpgXp+=prior.count<SMOOTH_EARLY_COUNT?(won?12:10):(won?6:5);
   }else if(settled.archive!.eligibleSets!>d.archive!.eligibleSets!)eligibleRpgXp+=won?12:10;
   if(!life.court){rpg=creditSet(rpg,{id:'quick:'+n,won});assert.equal(creditSet(rpg,{id:'quick:'+n,won}),rpg);}
   d=life.season&&!life.court?grantDailyCase(d,settled,1+Math.floor((n-1)/life.season)):settled;
   // 'collector': after the Crown, buy the already-open Sport case tier most likely to add a new model per PP.
   const locked=upgrade?upgradeTargetState(d.archive!)?.target:undefined;
   const tier=v7?archiveTier(d.cleared):locked?archiveModel(locked).tier:cases!=='top'&&d.cleared===4?bestCollectionTier(d)?.tier??archiveTier(d.cleared):archiveTier(d.cleared);
   if(fixedFocus&&!preferred&&d.cleared===4)preferred=d.archive!.owned.find(id=>archiveModel(id).tier===4&&['epic','legendary'].includes(archiveModel(id).grade));
   // Collection Mastery TEST policy: keep the locked target; otherwise aim at the strongest worn item below level V.
   const strength=(id:ModelId)=>Object.values(archiveModel(id).bonus).reduce((a,b)=>a+b,0);
   const aim=upgrade&&!v7?(upgradeTargetState(d.archive!)?.target??Object.values(d.archive!.equipped).filter(id=>upgradeTargetEligible(d.archive!,id,tier)).sort((a,b)=>strength(b)-strength(a))[0]):undefined;
   const req={kind:'sport' as const,...(fixedFocus==='test'&&preferred&&duplicateFocusEligible(d.archive!,preferred,tier)?{mergeTarget:preferred}:{}),...(aim&&upgradeTargetEligible(d.archive!,aim,tier)?{upgradeTarget:aim}:{})};
   const inside=Boolean(save.rankedCupV1?.active||save.rankedWorldV1?.active);
   if(!inside&&!deferCases&&living?.gear!==false&&archivePurchaseAllowed(d,tier,req,d.archive!.revision))d=buyArchiveCase(d,tier,req,d.archive!.revision);
   if(!inside&&cases==='commission'){const id=commissionOptions(d)[0];if(id&&d.athlete.economy.cashCents>=2*commissionPrice(id))d=commissionArchiveModel(d,id,d.archive!.revision);}
   const copies=v7?claimedMasteryCopies(d.archive!):undefined;
   // Same declared gear policy as Claude: maximize raw 4-axis item budget; not a proxy for the actual smoothed 3-axis readiness gate.
   const value=(id:Parameters<typeof archiveModel>[0])=>{if(v7){const points=integerPoolPointsV7(id,masteryLevel(copies!.get(id)??0),balance);assert(points,'unknown V7 item');return Object.values(points).reduce((a,b)=>a+b,0);}return Object.values(archiveModel(id).bonus).reduce((a,b)=>a+b,0);};
   if(!inside&&living?.gear!==false)for(const id of d.archive!.owned){const worn=d.archive!.equipped[archiveModel(id).slot];if((!preferred||archiveModel(id).slot!==archiveModel(preferred).slot)&&(!worn||value(id)>value(worn)))d=equipArchiveModel(d,id,d.archive!.revision);}
   if(!inside&&preferred)d=equipArchiveModel(d,preferred,d.archive!.revision);
   // A career that upgrades by hand: the player takes every level that is ready.
   if(!inside&&!d.draft&&d.archive!.manualMergeV1&&!life.hoard)for(const id of d.archive!.owned)for(let p=manualMergeProgress(d.archive!,id);p.ready;p=manualMergeProgress(d.archive!,id)){const next=claimManualMerge(d,id,p.level,d.archive!.revision);if(next===d)break;d=next;}
   save=ext.reconcile({...save,delta:d,rpg,...(life.court?{}:{result:{source:'canonical' as const}})}) as IncSave;
   assert.equal(save.rpg!.sets,n);
   // The skill web spends one point per level under its own law, checked by every reload; the older talents stop at 11.
   if(!rpg.skillWebV1)assert(earnedSp(rpg)<=11,'no new SP');
   if(pilot)assert.equal(pilotQualifiedXp(d),eligibleRpgXp);
   const worldBlock=save.inc!.world;
   const v7Row=v7?(()=>{const kit=kitItems(d.archive!),raw=balance?rawKitPointsBalance(kit):rawKitPointsV7(kit),actual=kitPoints(kit),list=d.cleared===FRONTIERS.length?pairList(d,worldBlock):undefined,previous=beforeLoop.delta.archive!,rival=playedSetup?.rivalName;
     assert(playedSetup&&save.result?.source==='live');assert.equal(save.delta.archive?.rarityPoolV1,7);
     const freshRival=rival!==undefined&&!met.has(rival);if(rival)met.add(rival);
     return {pool:7 as const,taskPPEnrolled:Boolean(d.archive!.taskPPV1),taskPP:taskPPForSet(d,n),clock:d.clockMs,caseDay:d.archive!.dailyWinsV1?.day,dailyUsed:d.archive!.dailyWinsV1?.used,worldDay:worldBlock?.daily?.day,calendarDay:dailyDay(d.clockMs),livingEnrolled:d.livingEnrolledV1,rivalEnrolled:d.rivalIdentityEnrolledV1,streakEnrolled:worldBlock?.returnStreakEnrolledV1,weeklyEnrolled:Boolean(worldBlock?.weeklyActivityV1),
       rival,freshRival,plan,champion:playedSetup.champion,event,road,call:due??listed,won,score:save.result.record.outcome.finalScore,
       localWins:d.localWins,preLocalWins:beforeLoop.delta.localWins,preRating:beforeLoop.delta.clubRatingV1,rating:d.clubRatingV1,couldPlayTitle:champion,preClub,body:Object.fromEntries(LIVING_AXES.map(a=>[a,livingLevel(d,a)])),gearStrength:gearStrength(d),rawFourAxes:raw,actualThreeAxes:actual,
       earnedCases:d.archive!.cases.slice(previous.cases.length).map(c=>c.kind),newOwned:d.archive!.owned.length-previous.owned.length,
       worldBeaten:list?.beaten??0,worldLevels:list?.total??0,worldGames:list?.games??0,steps:courtClock.steps-courtStarted.steps,points:courtClock.points-courtStarted.points};
   })():undefined;
   if(CHECKPOINTS.includes(n as typeof CHECKPOINTS[number])||marks.includes(n)||n===horizon){
     assert(validArchive(d),'archive failed replay');
     assert(validInc(save.inc,d,2),'inc failed validation');
     assert(save.inc!.bankCents<=passiveCapacity(save.inc!,d));
     const authority=new MemoryAuthority(),raw=encodeCandidate(save);
     const row=await authority.adopt(CANDIDATE_SLOT,raw);
     const restored=await game(authority).open(seed);
     assert.equal(restored.row.payload,row.payload);assert.equal(restored.save.delta.matchSeq,n);
     for(const other of [false,true,'challenger','rpg3'] as Profile[])if(other!==pilot)await assert.rejects(newGame(authority,other).open(seed),'cross-profile loaded');
     const late=pilot?pilotLateEntitledPP(d):0,elite=pilot?pilotEliteEntitledPP(d):0;
     assert(late+elite<=216);
     rows.push({seed,habit,pilot,policy,sets:n,wins:d.wins,clubs:d.cleared,medals:d.arenaMedals?.length??0,mastery:d.arenaMastery?.length??0,elite:d.tour?.eliteCompleted??{styles:0,mastery:0},
       cash:d.athlete.economy.cashCents,home:save.inc!.tier+1,trainerLevels:Object.fromEntries(TRACKS.map(k=>[k,trackLevel(save.inc!,k)])),spentCents:save.inc!.spentCents,axes:d.athlete.axes,
       drills,bonusEffort:{...save.inc!.bonusEffort},bonusEffortTotal:total(save.inc!.bonusEffort),passiveCollected,maxBank,sponsor:sponsorCentsH(d),bonusSponsor:pilot?pilotSponsorBonusCentsH(d):0,audience:audienceCentsH(save.inc!),
       level:athleteLevel(rpg),points:earnedSp(rpg),eligibleRpgXp,eligibleSets:d.archive!.eligibleSets,pp:d.archive!.ppHalf/2,late,elitePP:elite,
       owned:d.archive!.owned.length,paidCases:d.archive!.cases.filter(c=>c.kind==='sport').length,mergeIIPlus:[...claimedMasteryCopies(d.archive!).values()].filter(x=>masteryLevel(x)>1).length,
       outfits:describeAlphaRarityOutfits(d.archive).filter(o=>o.collected).length,peak:peakMastery(d,save.inc)?.axes.map(x=>x.tier)??null,wings:save.inc!.legacyWings??0,things:save.inc!.world?.things?.own.length??0,deals:save.inc!.world?.deals?.round??0,dealsKept:Object.values(save.inc!.world?.deals?.kept??{}).reduce((a,b)=>a+(b??0),0),dealCents,earnedCents:d.athlete.economy.lifetimeEarnedCents,legendaries:d.archive!.owned.filter(id=>archiveModel(id).grade==='legendary').length,reload:true,...(v7Row?{v7:v7Row}:{})});
     if(callback)await callback(save,n,authority);
   }else if(callback&&pilot){
     const award=pilotRewardForSet(d,n);
     if(award.latePP+award.elitePP>0){
       const authority=new MemoryAuthority();await authority.adopt(CANDIDATE_SLOT,encodeCandidate(save));
       await game(authority).open(seed);
       await callback(save,n,authority);
     }
   }
   life.after?.({n,won,kind:listed?'list':due?'call':road?'road':event?'arena':'ordinary',event:road??event,setup:playedSetup!,save});
   if(preCrown){preCrown.note({n,mark:playedMark,won,plan:playedPlan,setup:playedSetup!,save});if(save.delta.cleared===FRONTIERS.length)break;}
 }
 return rows;
}
export async function comparePlayable(output?:string){
 const rows=[];
 for(const seed of Array.from({length:3},(_,i)=>BASE_SEED+i))for(const habit of ['active','returning'] as Habit[])for(const pilot of [false,true]){
  const trace=await playCareer(seed,habit,pilot,300,'mixed',async(save,n,authority)=>{
   if(output&&seed===BASE_SEED&&habit==='returning'&&pilot){
     mkdirSync(output,{recursive:true});const row=await authority.read(CANDIDATE_SLOT);
     writeFileSync(join(output,'pilot-fixture-'+n+'.json'),JSON.stringify({row,claims:[]}));
     const reward=pilotRewardForSet(save.delta,n);
     if(reward.latePP+reward.elitePP>0)writeFileSync(join(output,'pilot-award-fixture.json'),JSON.stringify({row,claims:[],seq:n,reward}));
   }
  });
  rows.push(...trace);
 }
 return {method:'12 actual runtime canonical Quick reducer + real Inc extension purchase/advance/drill/collect/PP case loops; 3 fixed seeds × 2 visit patterns × baseline/pilot. Matched action policy (not fixed outcomes), actual earned results respond to changed builds. Exact serialized checkpoint reload cross-profile denial. Each 6 sets one legal home drill, 60% Cash invested; direct engine loop not human or full Live career. Separate verified Live path tested.',rows};
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1])console.log(JSON.stringify(await comparePlayable(process.argv[2]),null,2));
