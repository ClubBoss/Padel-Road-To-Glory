import assert from 'node:assert/strict';
import {createSportFirst} from '../src/experimental/v10g/sportFirst';
import {initializeFunctionalWorld} from '../src/experimental/v10d/career';
import {initializeEquipment,openEquipmentCase,buyPointCase,availablePool,equipFrame,buyBasicFrame,buyKnownTarget,pointPurchaseEligibility,validEquipment} from '../src/experimental/v10b/rewards';
import {FRAMES,frameIds,isTourFrame,type FrameId} from '../src/experimental/v10b/catalog';
import {frameRole} from '../src/experimental/v10b/architectureResearch';
import {initializeDevelopment,startHomeProgram,startCoach} from '../src/experimental/v10c/development';
import {suggestDevelopmentAxis} from '../src/experimental/v10c/developmentResearch';
import {advanceDelta,collectDelta,buyDeltaGear,buyHomeTrainingEquipment,improveDeltaHome,canPlayChampion,createDelta,deltaRival,deltaEliteUnlocked,deltaTourAllowedPlans,improveDeltaAxis,prepareDeltaMatch,settleDeltaMatch,startDeltaTour,startDeltaStudy,type DeltaArenaEvent,type DeltaState} from '../src/experimental/w19/deltaEngine';
import {getRivalProfile} from '../src/core/match/rivalProfiles';
import {serializeDelta,deserializeDelta} from '../src/experimental/w19/deltaStorage';
import type {MatchPlan} from '../src/core/match/rallyTrace';
import {bonusPoints,permanentDraw} from '../src/experimental/v10b/permanentRewards';

const axes=['power','agility','control'] as const;
const cups=['glass','overhead','precision'] as const;
const arms=['B0','A4','P','P-recovery'] as const;
const candidateOnly=process.argv.includes('--candidate-only');
const rows=[],profiles=[],sensitivity=[];
const long=process.argv.includes('--long');
const horizon=long?384:144;
for(const arm of arms)for(const engagement of ['low','ordinary','optimized'] as const){
 if(arm==='P-recovery'&&engagement!=='low')continue;
 if(candidateOnly&&arm!=='P'&&arm!=='P-recovery')continue;
 if(long&&(arm!=='P'||engagement!=='optimized'))continue;
 for(const build of ['power','agility','control','hybrid'] as const)for(let seed=0;seed<3;seed++){
  if(long&&(build!=='hybrid'||seed!==0))continue;
  const now=1796600000800+seed+(['power','agility','control','hybrid'].indexOf(build)*3);
  const permanent=arm==='P'||arm==='P-recovery';
  let s=arm==='B0'?initializeFunctionalWorld(initializeDevelopment(initializeEquipment(createDelta(now)))):createSportFirst(now,permanent);
  const initial=s.athlete.economy.cashCents;
  const favorite:FrameId=build==='power'?'club-drive':build==='agility'?'sparrow':build==='control'?'club-touch':'club-blend';
  const desired:FrameId=build==='power'?'overhead':build==='agility'?'kingfisher':build==='control'?'placement':'kingfisher';
  const role=frameRole(favorite);
  const interval=engagement==='low'?12:engagement==='ordinary'?6:4;
  let purse=0,contract=0,gear=0,home=0,props=0,basic=0,dupCash=0,earnedPP=0,spentPP=0,first=0,crown=0,eligible=0,elite=0,streak=0,maxLoss=0,preCrownMaxLoss=0,loss20=0,allHome=0,firstUseful=0,firstRare=0,firstDesired=0,firstTour=0,allRare=0,allTour=0,allCollection=0,sportCases=0,rareEligible=0,tourEligible=0,forced=0,rareForced=0,tourForced=0,newSport=0,dupSport=0,ppNew=0,ppDup=0,switches=0,trainingStarts=0,trainingMinutes=0,coachStarts=0,reviewStarts=0,gearActions=0,pointBuys=0,lastNew=0,maxNewGap=0,preCrownTour=0,eliteAttempts=0,eliteWins=0;
  const checkpoints=[],entitlements=[],newSetSeq=[];
  const collect=(x:DeltaState)=>{const n=collectDelta(x);contract+=n.athlete.economy.cashCents-x.athlete.economy.cashCents;return n;};
  for(let m=0;m<horizon;m++){
   const focus=build==='hybrid'?axes[m%3]!:build;
   const axis=suggestDevelopmentAxis(s.athlete.axes,focus,'guided',streak)??focus;
   if(m&&m%12===0)s=collect(advanceDelta(s,s.clockMs+8*3600000));
   if(m%interval===0){
    for(const a of engagement==='optimized'?axes:[axis]){const b=s;s=buyHomeTrainingEquipment(s,a);props+=b.athlete.economy.cashCents-s.athlete.economy.cashCents;}
    if(m%(interval*2)===0){const b=s;s=improveDeltaHome(s);home+=b.athlete.economy.cashCents-s.athlete.economy.cashCents;}
    if(s.housing===3&&!allHome)allHome=m+1;
    if(s.cleared&&!s.equipment!.owned.includes('sparrow')){const b=s;s=buyBasicFrame(s);basic+=b.athlete.economy.cashCents-s.athlete.economy.cashCents;}
    if(arm==='B0'){const b=s;s=buyDeltaGear(s,100);gear+=b.athlete.economy.cashCents-s.athlete.economy.cashCents;gearActions+=Number(b!==s);}
    const extended=engagement!=='low'||arm==='P-recovery'&&streak>=3;
    const b=s;s=startHomeProgram(s,axis,extended);if(b!==s){trainingStarts++;trainingMinutes+=extended?5:1;}
    if(engagement!=='low'){const b=s;s=startDeltaStudy(s);reviewStarts+=Number(b!==s);}
    s=collect(advanceDelta(s,s.clockMs+300000));
    if(engagement==='optimized'&&m%16===0){const b=s;s=startCoach(s,axis);coachStarts+=Number(b!==s);s=collect(advanceDelta(s,s.clockMs+30000));}
   }
   if(s.cleared===4&&s.arenaMedals?.length===3&&!s.tour?.active)s=startDeltaTour(s,'styles',deltaEliteUnlocked(s));
   const champ=canPlayChampion(s),event:DeltaArenaEvent|undefined=champ&&s.cleared===4?(s.tour?.active?cups.find(e=>!s.tour!.active!.rounds.some(r=>r.event===e)):cups.find(e=>!s.arenaMedals?.includes(e))??cups[m%3]):undefined;
   const isElite=Boolean(event&&s.tour?.active?.elite);
   const rival=deltaRival(s,champ,'club',event,isElite),suggested=getRivalProfile(rival.name,rival.axes).recommendedPlan;
   const plan:MatchPlan=engagement==='optimized'||streak>=3||build==='hybrid'?suggested:focus==='power'?'net_pressure':focus==='agility'?'patient_defense':'balanced';
   const allowed=event&&s.tour?.active?deltaTourAllowedPlans(s.tour,event):[],tactic=allowed.includes(suggested)?suggested:allowed[0]??plan;
   const owned=s.equipment!.owned;
   // Low uses a familiar common frame; ordinary upgrades only within its chosen role; optimized chooses focus.
   const same=owned.filter(id=>frameRole(id)===role);
   const choice=engagement==='optimized'?[...owned].sort((a,b)=>FRAMES[b].axes[focus]-FRAMES[a].axes[focus])[0]!:engagement==='ordinary'&&same.length?[...same].sort((a,b)=>FRAMES[b].axes[focus]-FRAMES[a].axes[focus])[0]!:owned.includes(favorite)?favorite:s.equipment!.equipped==='borrowed'?owned.find(id=>id!=='borrowed')??'borrowed':s.equipment!.equipped;
   if(s.equipment!.equipped!==choice){s=equipFrame(s,choice);switches++;}
   // Frozen earned A4 states: same opponent, athlete, tactic, seed. No fabricated owned reward or settlement.
   if(arm==='A4'&&engagement!=='optimized'&&[23,47,71,119].includes(m)){
    const pairs=[['club-touch','placement','tour-touch'],['club-drive','overhead','tour-drive']] as const;
    for(const pair of pairs){
     const outcomes=pair.map(id=>{
      const projected={...s,equipment:{...s.equipment!,equipped:id}};
      const match=prepareDeltaMatch(projected,champ,plan,event,isElite).draft!.choices[tactic];
      const own=match.events.filter(e=>e.winningPair==='player_pair');
      const relevant=own.filter(e=>pair[0]==='club-touch'?['lob','bandeja'].includes(e.shotType):['smash','vibora'].includes(e.shotType)).length;
      return {id,won:match.winner==='player_pair',points:own.length,rolePoints:relevant,total:match.events.length};
     });profiles.push({engagement,build,seed,seq:m+1,rival:rival.name,champ,isElite,axes:s.athlete.axes,outcomes});
    }
   }
   const before=s;s=settleDeltaMatch(prepareDeltaMatch(s,champ,plan,event,isElite),tactic);
   assert.equal(s.matchSeq,before.matchSeq+1);purse+=s.last!.cashCents;assert.equal(settleDeltaMatch(s,tactic),s);
   const won=s.last!.match.winner==='player_pair';
   if(isElite){eliteAttempts++;eliteWins+=Number(won);}
   streak=won?0:streak+1;maxLoss=Math.max(maxLoss,streak);if(s.cleared<4)preCrownMaxLoss=Math.max(preCrownMaxLoss,streak);if(streak===20)loss20++;
   if(s.cleared&&!first)first=m+1;if(s.cleared===4&&!crown)crown=m+1;
   if(deltaEliteUnlocked(s)&&!eligible)eligible=m+1;if(s.tour?.eliteCompleted?.styles&&!elite)elite=m+1;
   for(const c of s.equipment!.cases.filter(c=>!c.receipt)){
    const b=s;s=openEquipmentCase(s,c.id);assert.notEqual(s,b);assert.equal(openEquipmentCase(s,c.id),s);
    const r=s.equipment!.cases.find(x=>x.id===c.id)!.receipt!;
    const dup=b.equipment!.owned.includes(r.item);
    sportCases++;rareEligible+=Number(c.pool==='circuit-1'||c.pool==='title-1');tourEligible+=Number(c.pool==='tour-1');
    dupCash+=r.cash??0;earnedPP+=r.points;dupSport+=Number(dup);newSport+=Number(!dup);
    if(r.points){if(dup)ppDup++;else ppNew++;}
    if(r.guaranteed){assert.ok(!dup);forced++;if(isTourFrame(r.item))tourForced++;else rareForced++;}
    if(!dup){maxNewGap=Math.max(maxNewGap,m+1-lastNew);lastNew=m+1;newSetSeq.push(m+1);}
    entitlements.push({id:c.id,pool:c.pool,seq:c.seq!,tier:c.earnedTier??null,receipt:r});
   }
   const reqs:FrameId[]=[desired,...frameIds(permanent).filter(id=>id!==desired&&FRAMES[id].rarity==='rare')];
   const target:FrameId|undefined=reqs.find(id=>pointPurchaseEligibility(s,s.equipment!.revision,{item:id}).allowed);
   if(target){const old=s,quote=pointPurchaseEligibility(s,s.equipment!.revision,{item:target});s=buyKnownTarget(s,target,s.equipment!.revision);assert.notEqual(s,old);spentPP+=quote.price;pointBuys++;assert.equal(buyKnownTarget(s,target,old.equipment!.revision),s);}
   else if(!permanent&&frameIds(false).filter(id=>id!=='borrowed'&&id!=='sparrow').some(id=>!s.equipment!.owned.includes(id))&&pointPurchaseEligibility(s,s.equipment!.revision,{pool:availablePool(s)}).allowed){
    const old=s;s=buyPointCase(s,s.equipment!.revision,availablePool(s));assert.notEqual(s,old);spentPP+=38;earnedPP+=s.equipment!.cases.at(-1)!.receipt!.points;pointBuys++;
   }
   if(s.equipment!.owned.some(id=>id!=='borrowed')&&!firstUseful)firstUseful=m+1;
   if(s.equipment!.owned.some(id=>FRAMES[id].rarity==='rare')&&!firstRare)firstRare=m+1;
   if(s.equipment!.owned.includes(desired)&&!firstDesired)firstDesired=m+1;
   if(s.equipment!.owned.some(isTourFrame)&&!firstTour){firstTour=m+1;preCrownTour=Number(!crown);}
   if(['placement','overhead','kingfisher'].every(id=>s.equipment!.owned.includes(id as FrameId))&&!allRare)allRare=m+1;
   if(['tour-touch','tour-drive'].every(id=>s.equipment!.owned.includes(id as FrameId))&&!allTour)allTour=m+1;
   if(frameIds(permanent).every(id=>s.equipment!.owned.includes(id))&&!allCollection)allCollection=m+1;
   if(m%(engagement==='low'?3:engagement==='ordinary'?2:1)===0)s=improveDeltaAxis(s,axis);
   assert.equal(s.athlete.economy.cashCents,initial+purse+contract+dupCash-gear-home-props-basic);
   assert.equal(s.equipment!.points,earnedPP-spentPP);
   assert.ok(validEquipment(s));
   if(m%12===0||[47,71,143].includes(m)){const r=deserializeDelta(serializeDelta(s));assert.ok(r);s=r;}
   if([23,47,71,95,143,horizon-1].includes(m))checkpoints.push({sets:m+1,first,crown,eligible,elite,streak,maxLoss,preCrownMaxLoss,loss20,purse,contract,dupCash,gear,home,props,basic,cash:s.athlete.economy.cashCents,earned:s.athlete.economy.lifetimeEarnedCents,axes:s.athlete.axes,allHome,firstUseful,firstRare,firstDesired,firstTour,allRare,allTour,allCollection,sportCases,rareEligible,tourEligible,forced,rareForced,tourForced,newSport,dupSport,ppNew,ppDup,switches,trainingStarts,trainingMinutes,coachStarts,reviewStarts,gearActions,pointBuys,earnedPP,spentPP,points:s.equipment!.points,owned:s.equipment!.owned,gearLevel:s.gearLevel,maxNewGap,tailWithoutNew:lastNew?m+1-lastNew:m+1,preCrownTour,eliteAttempts,eliteWins});
  }
  rows.push({arm,engagement,build,seed,now,checkpoints,entitlements,newSetSeq});
  // Reward-only counterfactual using actual integrated sporting entitlement schedule.
  // No effect on match paths; compare PP frequencies/amounts and targets with guarantee threshold fixed.
  if(arm==='P')for(const [chance,amount,price,threshold] of [[20,8,36,3],[25,12,36,3],[35,12,36,3],[35,12,48,3],[35,12,36,2],[35,12,36,4]]){
   const acquired=new Set<FrameId>(['borrowed','sparrow']);let pp=0,generated=0,spent=0,rareMisses=0,tourMisses=0,targetSeq=0,firstTourSeq=0,allTourSeq=0,allRareSeq=0,guarantees=0,desiredSeq=0,newSport=0,eligibleCount=0,tourCount=0;
   for(const c of entitlements){
    const entry={id:c.id,pool:c.pool,seq:c.seq};
    const r=permanentDraw(now,entry,{owned:acquired,rareMisses,tourMisses},threshold!);
    acquired.add(r.item);rareMisses=r.rareMisses;tourMisses=r.tourMisses;guarantees+=Number(r.guaranteed);newSport+=Number(!r.duplicate);
    eligibleCount+=Number(c.pool==='circuit-1'||c.pool==='title-1');tourCount+=Number(c.pool==='tour-1');
    const bonus=bonusPoints(now,c.id,chance,amount);pp+=bonus;generated+=bonus;
    if(!acquired.has(desired)&&pp>=price!&&entitlements.some(e=>e.id==='milestone:title:2'&&e.seq<=c.seq)){acquired.add(desired);pp-=price!;spent+=price!;targetSeq=c.seq;}
    if(acquired.has(desired)&&!desiredSeq)desiredSeq=c.seq;
    if([...acquired].some(isTourFrame)&&!firstTourSeq)firstTourSeq=c.seq;
    if(['tour-touch','tour-drive'].every(id=>acquired.has(id as FrameId))&&!allTourSeq)allTourSeq=c.seq;
    if(['placement','overhead','kingfisher'].every(id=>acquired.has(id as FrameId))&&!allRareSeq)allRareSeq=c.seq;
   }
   sensitivity.push({engagement,build,seed,chance,amount,price,threshold,pp,generated,spent,targetSeq,desiredSeq,firstTourSeq,allTourSeq,allRareSeq,guarantees,newSport,eligibleCount,tourCount});
  }
 }
}
console.log(JSON.stringify({horizon,rows,profiles,sensitivity},null,2));
