import {freshRpg,toggleMinor,usedCapacity} from '../src/experimental/v10i/rpg';
import {chooseDeltaPerk} from '../src/experimental/w19/deltaEngine';
import assert from 'node:assert/strict';
import {createSportFirst} from '../src/experimental/v10g/sportFirst';
import {openEquipmentCase,buyPointCase,availablePool,equipFrame,buyBasicFrame,buyKnownTarget,pointPurchaseEligibility,validEquipment} from '../src/experimental/v10b/rewards';
import {FRAMES,frameIds,isTourFrame,type FrameId} from '../src/experimental/v10b/catalog';
import {frameRole} from '../src/experimental/v10b/architectureResearch';
import {startHomeProgram,startCoach} from '../src/experimental/v10c/development';
import {suggestDevelopmentAxis} from '../src/experimental/v10c/developmentResearch';
import {advanceDelta,collectDelta,buyHomeTrainingEquipment,improveDeltaHome,canPlayChampion,deltaRival,deltaEliteUnlocked,deltaTourAllowedPlans,improveDeltaAxis,prepareDeltaMatch,settleDeltaMatch,startDeltaTour,cancelDeltaTour,startDeltaStudy,deltaCupObjective,type DeltaArenaEvent,type DeltaState} from '../src/experimental/w19/deltaEngine';
import {getRivalProfile} from '../src/core/match/rivalProfiles';
import {serializeDelta,deserializeDelta} from '../src/experimental/w19/deltaStorage';
import type {MatchPlan} from '../src/core/match/rallyTrace';
import {accessory,ownedAccessories,equipAccessory,kitBonus,accessoryIds,type AccessoryId} from '../src/experimental/v10h/athleteKit';
import {effectiveAxes,DELTA_PERKS} from '../src/experimental/w19/deltaEngine';
import {simulatePracticeMatch} from '../src/core/match/practiceMatch';
import type {PrimaryAxes} from '../src/core/types';

const axes=['power','agility','control'] as const;
const cups=['glass','overhead','precision'] as const;
const arms=['P','K','K-common','K-recovery'] as const;

const rows=[],profiles=[],allocation=[],gradeResults=[];
const long=process.argv.includes('--long');
const mastery=process.argv.includes('--mastery');
const horizon=mastery?288:long?384:144;
const calibrated=process.argv.includes('--sporting-calibrated');
const heldout=process.argv.includes('--heldout');
const fresh=process.argv.includes('--fresh');
const telemetry=process.argv.includes('--telemetry');
const adaptive=process.argv.includes('--adaptive');
const bridge=process.argv.includes('--bridge');
const seedCount=fresh||process.argv.includes('--xi-fresh')?6:3;
const rpg=process.argv.includes('--sporting-rpg');
const rpgC=process.argv.includes('--model-c');
const t0=process.argv.includes('--t0');
const xiFresh=process.argv.includes('--xi-fresh');
const adaptiveLow=process.argv.includes('--adaptive-low');
const net=process.argv.includes('--sporting-net');
const p0=process.argv.includes('--sporting-p0');
const causal=rpg||net||p0||calibrated||process.argv.includes('--sporting-candidate');
const sporting=causal||process.argv.includes('--sporting-baseline');
for(const arm of arms)for(const engagement of ['low','ordinary','optimized'] as const){
 if(mastery&&(arm!=='K'||engagement!=='optimized'))continue;
 if((bridge||adaptive||adaptiveLow)&&engagement!=='low')continue;
 if(sporting&&arm==='P')continue;
 if(arm==='K-recovery'&&engagement!=='low'||arm==='K-common'&&engagement!=='ordinary')continue;
 if(long&&(arm!=='K'||engagement!=='optimized'))continue;
 for(const build of ['power','agility','control','hybrid'] as const)for(let seed=0;seed<seedCount;seed++){
  if(long&&(build!=='hybrid'||seed!==0))continue;
  const now=(xiFresh?1796600183721:fresh?1796600097193:heldout?1796600025100:1796600000800)+seed+(['power','agility','control','hybrid'].indexOf(build)*seedCount);
  const permanent=true;
  let s=createSportFirst(now,true,arm!=='P',rpg?'causal_v4':net?'causal_v3':p0?'causal_p0':calibrated?'causal_v2':causal);
  if(rpg)s={...s,rpg:freshRpg(rpgC?'C':'A',t0?'T0':'T1')};
  let talentActions=0,talentXp=0;
  const initialAxes={...s.athlete.axes};
  const access:Record<string,number>={};let accessorySwitches=0,firstFunctional=0,fullKit=0,lastAnyNew=0,firstAccessoryLegend=0;
  const initial=s.athlete.economy.cashCents;
  const favorite:FrameId=build==='power'?'club-drive':build==='agility'?'sparrow':build==='control'?'club-touch':'club-blend';
  const desired:FrameId=build==='power'?'overhead':build==='agility'?'kingfisher':build==='control'?'placement':'kingfisher';
  const role=frameRole(favorite);
  const interval=engagement==='low'?12:engagement==='ordinary'?6:4;
  let firstWin=0,firstWinMs=0,firstTitleMs=0,crownMs=0,eligibleMs=0,eliteMs=0;
  const objectiveStats={v1:0,v2:0,v3:0,arenaSets:0,wonArenaSets:0};
  let purse=0,contract=0,gear=0,home=0,props=0,basic=0,dupCash=0,earnedPP=0,spentPP=0,first=0,crown=0,eligible=0,elite=0,streak=0,maxLoss=0,preCrownMaxLoss=0,loss20=0,allHome=0,firstUseful=0,firstRare=0,firstDesired=0,firstTour=0,allRare=0,allTour=0,allCollection=0,sportCases=0,rareEligible=0,tourEligible=0,forced=0,rareForced=0,tourForced=0,newSport=0,dupSport=0,ppNew=0,ppDup=0,switches=0,trainingStarts=0,trainingMinutes=0,coachStarts=0,reviewStarts=0,gearActions=0,pointBuys=0,lastNew=0,maxNewGap=0,preCrownTour=0,eliteAttempts=0,eliteWins=0;
  const checkpoints=[],entitlements=[],newSetSeq=[],masteryRows=[],diagnostics=[];
  let bridgeMatches=0,axisActions=0,axisSuccess=0;
  const collect=(x:DeltaState)=>{const n=collectDelta(x);contract+=n.athlete.economy.cashCents-x.athlete.economy.cashCents;return n;};
  for(let m=0;m<horizon;m++){
   const focus=build==='hybrid'?axes[m%3]!:build;
   const axis=(adaptive||adaptiveLow)&&engagement==='low'&&streak>=3?[...axes].sort((a,b)=>s.athlete.axes[a]-s.athlete.axes[b])[0]!:suggestDevelopmentAxis(s.athlete.axes,focus,'guided',streak)??focus;
   if(m&&m%12===0)s=collect(advanceDelta(s,s.clockMs+8*3600000));
   if(m%interval===0){
    for(const a of engagement==='optimized'?axes:[axis]){const b=s;s=buyHomeTrainingEquipment(s,a);props+=b.athlete.economy.cashCents-s.athlete.economy.cashCents;}
    if(m%(interval*2)===0){const b=s;s=improveDeltaHome(s);home+=b.athlete.economy.cashCents-s.athlete.economy.cashCents;}
    if(s.housing===3&&!allHome)allHome=m+1;
    if(s.cleared&&!s.equipment!.owned.includes('sparrow')){const b=s;s=buyBasicFrame(s);basic+=b.athlete.economy.cashCents-s.athlete.economy.cashCents;}

    const extended=engagement!=='low'||arm==='K-recovery'&&streak>=3;
    const b=s;s=startHomeProgram(s,axis,extended);if(b!==s){trainingStarts++;trainingMinutes+=extended?5:1;}
    if(engagement!=='low'){const b=s;s=startDeltaStudy(s);reviewStarts+=Number(b!==s);}
    s=collect(advanceDelta(s,s.clockMs+300000));
    if(engagement==='optimized'&&m%16===0){const b=s;s=startCoach(s,axis);coachStarts+=Number(b!==s);s=collect(advanceDelta(s,s.clockMs+30000));}
   }
   if(mastery&&m===144&&s.tour?.active)s=cancelDeltaTour(s);
   if(s.cleared===4&&s.arenaMedals?.length===3&&!s.tour?.active){
    if(mastery&&m>=144){if(!s.tour?.completed.mastery)s=startDeltaTour(s,'mastery');else if(!s.tour?.eliteCompleted?.mastery)s=startDeltaTour(s,'mastery',deltaEliteUnlocked(s));}
    else s=startDeltaTour(s,'styles',deltaEliteUnlocked(s));
   }
   const useBridge=bridge&&engagement==='low'&&s.cleared<4&&canPlayChampion(s)&&streak>=3;bridgeMatches+=Number(useBridge);
   const champ=canPlayChampion(s)&&!useBridge,event:DeltaArenaEvent|undefined=champ&&s.cleared===4?(s.tour?.active?cups.find(e=>!s.tour!.active!.rounds.some(r=>r.event===e)):cups.find(e=>!s.arenaMedals?.includes(e))??cups[m%3]):undefined;
   const isElite=Boolean(event&&s.tour?.active?.elite);
   const rival=deltaRival(s,champ,'club',event,isElite),suggested=getRivalProfile(rival.name,rival.axes).recommendedPlan;
   const masteryPlan:MatchPlan|undefined=mastery&&m>=144&&s.tour?.active?.format==='mastery'&&event?(event==='glass'?'patient_defense':event==='overhead'?'net_pressure':'balanced'):undefined;
   const plan:MatchPlan=masteryPlan??(engagement==='optimized'||streak>=3||build==='hybrid'?suggested:focus==='power'?'net_pressure':focus==='agility'?'patient_defense':'balanced');
   const allowed=event&&s.tour?.active?deltaTourAllowedPlans(s.tour,event):[],tactic=masteryPlan??(allowed.includes(suggested)?suggested:allowed[0]??plan);
   const commonOnly=arm==='K-common'||engagement==='low'&&!adaptiveLow;
   const owned=s.equipment!.owned.filter(id=>!commonOnly||FRAMES[id].rarity!=='rare');
   const same=owned.filter(id=>frameRole(id)===role);
   const choice=adaptiveLow&&engagement==='low'&&m%interval!==0?s.equipment!.equipped:engagement==='optimized'||adaptiveLow&&engagement==='low'?[...owned].sort((a,b)=>FRAMES[b].axes[focus]-FRAMES[a].axes[focus])[0]!:engagement==='ordinary'&&same.length?[...same].sort((a,b)=>FRAMES[b].axes[focus]-FRAMES[a].axes[focus])[0]!:owned.includes(favorite)?favorite:s.equipment!.equipped==='borrowed'?owned.find(id=>id!=='borrowed')??'borrowed':s.equipment!.equipped;
   if(s.equipment!.equipped!==choice){s=equipFrame(s,choice);switches++;}
   if(s.athleteKit&&(!adaptiveLow||engagement!=='low'||m%interval===0))for(const slot of ['shoes','overgrip'] as const){
    const candidates=ownedAccessories(s).filter(id=>accessory(id).slot===slot&&(!commonOnly||['starter','common'].includes(accessory(id).grade)));
    const weighted=(id:AccessoryId)=>{const b=accessory(id).bonus;return b.power*(focus==='power'?2:1)+b.agility*(focus==='agility'?2:1)+b.control*(focus==='control'?2:1);};
    const best=candidates.sort((a,b)=>weighted(b)-weighted(a))[0]!;
    const before=s;s=equipAccessory(s,best,s.athleteKit!.revision);accessorySwitches+=Number(before!==s);
   }
   if(arm==='K'&&!long&&!sporting&&[23,47,71,119].includes(m)){
    // Actual engine, frozen earned state. Synthetic reallocation only, never settled/saved.
    const base=s.athlete.axes,eff=effectiveAxes(s),mass=axes.reduce((sum,a)=>sum+eff[a]-initialAxes[a],0);
    const gains=axes.map(a=>Math.max(0,base[a]-initialAxes[a])),gainTotal=gains.reduce((a,b)=>a+b,0);
    const weights=axes.map(a=>a===focus?.6:.2);
    const match=(b:PrimaryAxes,e:PrimaryAxes)=>{
     // Select the same desired signature only when permanent base qualifies; no gear-based unlock.
     const eligible=Boolean(s.cleared)&&b[focus]>=(focus==='control'?6:5);
     const perk=DELTA_PERKS[focus];
     const athlete={...s.athlete,axes:e,selectedPartnerId:!champ&&s.trialPartner?s.trialPartner:s.athlete.selectedPartnerId,readiness:{energy:80,nutrition:80,morale:80,fatigue:0},loadout:eligible?{...s.athlete.loadout,equippedPerkIds:[perk]}:s.athlete.loadout,perkMastery:eligible?{...s.athlete.perkMastery,[perk]:{level:1,xp:0}}:s.athlete.perkMastery};
     const x=simulatePracticeMatch(athlete,s.athlete.createdAtMs+':delta:'+(m+1),rival,plan,tactic,true,eligible?{perkId:perk,baseAxis:b[focus]}:undefined,false);
     return {won:x.winner==='player_pair',points:x.events.filter(e=>e.winningPair==='player_pair').length,eligible,base:b,effective:e};
    };
    if(mass<=axes.reduce((sum,a)=>sum+30-initialAxes[a],0))for(const share of [0,.25,.4,.5]){
     const b={...initialAxes},e={...initialAxes};
     axes.forEach((a,i)=>{b[a]=Math.min(30,b[a]+mass*(1-share)*(gainTotal?gains[i]!/gainTotal:1/3));});
     let remainder=mass*(1-share)-axes.reduce((sum,a)=>sum+b[a]-initialAxes[a],0);
     for(const a of axes){const add=Math.min(30-b[a],Math.max(0,remainder));b[a]+=add;remainder-=add;}
     axes.forEach((a,i)=>{e[a]=b[a]+mass*share*weights[i]!;});
     // Extreme conceptual allocations can exceed the saved engine's 40-axis guard.
     // Report separately and omit all shares for the same snapshot below, not a playable state.
     const feasible=axes.every(a=>b[a]<=30&&e[a]<=40);
     assert.ok(Math.abs(axes.reduce((sum,a)=>sum+e[a]-initialAxes[a],0)-mass)<1e-8);
     allocation.push({engagement,build,seed,seq:m+1,share,mass,feasible,...match(b,e)});
    }
    for(const [ladder,levels] of [['compact',5],['seven',7]] as const)for(let grade=0;grade<levels;grade++){
     const bonus=4*grade/(levels-1),e={...base};
     axes.forEach((a,i)=>{e[a]+=bonus*weights[i]!;});
     gradeResults.push({engagement,build,seed,seq:m+1,ladder,grade,bonus,...match(base,e)});
    }
    // Same grade and generation, compare actual profiles against same frozen state, independent of acquisition.
    for(const pair of [['shoe-stable','shoe-swift'],['grip-rare','grip-attack'],['shoe-legend','shoe-next']] as const)for(const id of pair){
     const projected={...s,athleteKit:{...s.athleteKit!,active:{...s.athleteKit!.active,[accessory(id).slot]:id}}};
     const d=prepareDeltaMatch(projected,champ,plan,event,isElite).draft!.choices[tactic],own=d.events.filter(x=>x.winningPair==='player_pair');
     profiles.push({engagement,build,seed,seq:m+1,id,won:d.winner==='player_pair',points:own.length,attackPoints:own.filter(x=>['smash','vibora'].includes(x.shotType)).length,controlPoints:own.filter(x=>['lob','bandeja'].includes(x.shotType)).length,plan,tactic,profilePoints:own.filter(x=>accessory(id).slot==='shoes'?x.rallyLength>=6:['lob','bandeja'].includes(x.shotType)).length});
    }
   }
   // One persistent specialization, never mandatory per-match switching.
   if(rpg&&s.cleared&&engagement!=='low'||s.cleared&&adaptiveLow&&streak>=3){
    const want=build==='hybrid'?'control':build;
    if(!s.equipped&&s.athlete.axes[want]>=(want==='control'?6:5)&&s.xp>=30){const b=s;s=chooseDeltaPerk(s,want);talentActions+=Number(b!==s);talentXp+=b.xp-s.xp;}
    const minor=build==='hybrid'?'agility':want;
    if(rpg&&!t0&&!s.rpg!.learned.includes(minor)&&usedCapacity(s)<3&&s.xp>=15&&s.athlete.axes[minor]>=5){const b=s;s=toggleMinor(s,minor);talentActions+=Number(b!==s);talentXp+=b.xp-s.xp;}
   }
   const before=s;let prepared=prepareDeltaMatch(s,champ,plan,event,isElite);
   if(mastery&&m>=144&&event){const restored=deserializeDelta(serializeDelta(prepared));assert.ok(restored);prepared=restored;}
   s=settleDeltaMatch(prepared,tactic);
   assert.equal(s.matchSeq,before.matchSeq+1);purse+=s.last!.cashCents;assert.equal(settleDeltaMatch(s,tactic),s);
   const won=s.last!.match.winner==='player_pair';
   if(telemetry){const match=s.last!.match,own=match.events.filter(e=>e.winningPair==='player_pair'),xs=match.events.filter(e=>e.causalExchange);diagnostics.push({seq:m+1,frontier:before.cleared,rival:rival.name,rivalAxes:rival.axes,champ,event:event??null,elite:isElite,localWins:before.localWins,tour:before.tour,axes:before.athlete.axes,effective:effectiveAxes(before),xp:before.xp,owned:before.equipment!.owned,frame:before.equipment!.equipped,kit:before.athleteKit?.active,partner:match.partnerName,side:match.playerSide,learned:before.learned,equipped:before.equipped,plan,tactic,streakBefore:streak,won,points:match.events.length,ownPoints:own.length,ownErrors:match.events.filter(e=>e.winningPair==='opponent_pair'&&e.shotType==='unforced_error').length,causal:xs.length,causalWon:xs.filter(e=>e.winningPair==='player_pair').length,ixGlassLegal:xs.filter(e=>e.causalExchange?.actor==='player_pair'&&!e.causalExchange.calibration?.opportunity).length,ixGlassIntent:xs.filter(e=>e.causalExchange?.actor==='player_pair'&&e.causalExchange.calibration?.selectedIntent==='glass_return').length,glassAttempts:xs.filter(e=>e.causalExchange?.actor==='player_pair'&&e.causalExchange.action==='glass_return').length,glassClean:xs.filter(e=>e.causalExchange?.actor==='player_pair'&&e.causalExchange.action==='glass_return'&&e.causalExchange.execution.success).length,netGlassLegal:xs.reduce((n,e)=>n+(e.causalExchange?.net?.steps.filter(z=>z.actor==='player_pair'&&z.legal.includes('glass_return')).length??0),0),netGlassAttempts:xs.reduce((n,e)=>n+(e.causalExchange?.net?.steps.filter(z=>z.actor==='player_pair'&&z.action==='glass_return').length??0),0),netGlassClean:xs.reduce((n,e)=>n+(e.causalExchange?.net?.steps.filter(z=>z.actor==='player_pair'&&z.action==='glass_return'&&z.roll.success).length??0),0),netGlassWon:own.filter(e=>e.causalExchange?.net?.steps.some(z=>z.actor==='player_pair'&&z.action==='glass_return'&&z.roll.success)).length,glassWon:own.filter(e=>e.causalExchange?.actor==='player_pair'&&e.causalExchange.action==='glass_return'&&e.causalExchange.execution.success).length,trainingMinutes,trainingStarts,reviewStarts,coachStarts});}
   if(won&&!firstWin){firstWin=m+1;firstWinMs=s.clockMs-now;}
   if(event){objectiveStats.arenaSets++;objectiveStats.wonArenaSets+=Number(won);objectiveStats.v1+=Number(deltaCupObjective(event,s.last!.match,1).achieved);objectiveStats.v2+=Number(deltaCupObjective(event,s.last!.match,2).achieved);objectiveStats.v3+=Number(deltaCupObjective(event,s.last!.match,3).achieved);}
   if(mastery&&m>=144&&event){
    const v1=deltaCupObjective(event,s.last!.match,1),v2=deltaCupObjective(event,s.last!.match,2),v3=deltaCupObjective(event,s.last!.match,3);
    const expectedVersion=causal?3:2;assert.equal(s.last!.arenaObjectiveVersion,expectedVersion);
    const obj=causal?v3:v2;
    assert.equal(s.last!.arenaMastered??false,Boolean(before.arenaMedals?.includes(event)&&!before.arenaMastery?.includes(event)&&obj.achieved));
    if(before.tour?.active?.format==='mastery'&&Boolean(before.tour.active.elite)===isElite&&!before.tour.active.rounds.some(r=>r.event===event)){
     const progressed=(s.tour?.active?.rounds.length??0)>before.tour.active.rounds.length||(!s.tour?.active&&Boolean(obj.achieved));
     assert.equal(progressed,obj.achieved);
    }
    assert.ok(deserializeDelta(serializeDelta(s)));
    masteryRows.push({seq:m+1,event,plan,tactic,elite:isElite,won,v1,v2,v3,mastered:s.last!.arenaMastered??false,tourBefore:before.tour,tourAfter:s.tour,receiptVersion:s.last!.arenaObjectiveVersion});
   }
   if(isElite){eliteAttempts++;eliteWins+=Number(won);}
   streak=won?0:streak+1;maxLoss=Math.max(maxLoss,streak);if(s.cleared<4)preCrownMaxLoss=Math.max(preCrownMaxLoss,streak);if(streak===20)loss20++;
   if(s.cleared&&!first){first=m+1;firstTitleMs=s.clockMs-now;}if(s.cleared===4&&!crown){crown=m+1;crownMs=s.clockMs-now;}
   if(deltaEliteUnlocked(s)&&!eligible){eligible=m+1;eligibleMs=s.clockMs-now;}if(s.tour?.eliteCompleted?.styles&&!elite){elite=m+1;eliteMs=s.clockMs-now;}
   for(const c of s.equipment!.cases.filter(c=>!c.receipt)){
    const oldOwned=ownedAccessories(s);
    const b=s;s=openEquipmentCase(s,c.id);assert.notEqual(s,b);assert.equal(openEquipmentCase(s,c.id),s);
    const r=s.equipment!.cases.find(x=>x.id===c.id)!.receipt!;
    const dup=b.equipment!.owned.includes(r.item);
    for(const id of ownedAccessories(s).filter(id=>!oldOwned.includes(id))){access[id]=m+1;lastAnyNew=m+1;if(!firstFunctional&&accessory(id).slot==='shoes')firstFunctional=m+1;if(id==='shoe-legend')firstAccessoryLegend=m+1;}
    if(!dup)lastAnyNew=m+1;
    sportCases++;rareEligible+=Number(c.pool==='circuit-1'||c.pool==='title-1');tourEligible+=Number(c.pool==='tour-1');
    dupCash+=r.cash??0;earnedPP+=r.points;dupSport+=Number(dup);newSport+=Number(!dup);
    if(r.points){if(dup)ppDup++;else ppNew++;}
    if(r.guaranteed){assert.ok(!dup);forced++;if(isTourFrame(r.item))tourForced++;else rareForced++;}
    if(!dup){maxNewGap=Math.max(maxNewGap,m+1-lastNew);lastNew=m+1;newSetSeq.push(m+1);}
    entitlements.push({id:c.id,pool:c.pool,seq:c.seq!,tier:c.earnedTier??null,receipt:r});
   }
   const reqs:FrameId[]=[desired,...frameIds(permanent).filter(id=>id!==desired&&FRAMES[id].rarity==='rare')];
   const target:FrameId|undefined=reqs.find(id=>pointPurchaseEligibility(s,s.equipment!.revision,{item:id}).allowed);
   if(target){lastAnyNew=m+1;const old=s,quote=pointPurchaseEligibility(s,s.equipment!.revision,{item:target});s=buyKnownTarget(s,target,s.equipment!.revision);assert.notEqual(s,old);spentPP+=quote.price;pointBuys++;assert.equal(buyKnownTarget(s,target,old.equipment!.revision),s);}
   else if(!permanent&&frameIds(false).filter(id=>id!=='borrowed'&&id!=='sparrow').some(id=>!s.equipment!.owned.includes(id))&&pointPurchaseEligibility(s,s.equipment!.revision,{pool:availablePool(s)}).allowed){
    const old=s;s=buyPointCase(s,s.equipment!.revision,availablePool(s));assert.notEqual(s,old);spentPP+=38;earnedPP+=s.equipment!.cases.at(-1)!.receipt!.points;pointBuys++;
   }
   if(s.equipment!.owned.some(id=>id!=='borrowed')&&!firstUseful)firstUseful=m+1;
   if(s.equipment!.owned.some(id=>FRAMES[id].rarity==='rare')&&!firstRare)firstRare=m+1;
   if(s.equipment!.owned.includes(desired)&&!firstDesired)firstDesired=m+1;
   if(s.equipment!.owned.some(isTourFrame)&&!firstTour){firstTour=m+1;preCrownTour=Number(!crown);}
   if(['placement','overhead','kingfisher'].every(id=>s.equipment!.owned.includes(id as FrameId))&&!allRare)allRare=m+1;
   if(['tour-touch','tour-drive'].every(id=>s.equipment!.owned.includes(id as FrameId))&&!allTour)allTour=m+1;
   if(s.athleteKit&&!fullKit&&ownedAccessories(s).length===accessoryIds.length&&frameIds(true).every(id=>s.equipment!.owned.includes(id)))fullKit=m+1;
   if(frameIds(permanent).every(id=>s.equipment!.owned.includes(id))&&!allCollection)allCollection=m+1;
   if(m%(engagement==='low'?3:engagement==='ordinary'?2:1)===0){axisActions++;const b=s;s=improveDeltaAxis(s,axis);axisSuccess+=Number(s!==b);}
   assert.equal(s.athlete.economy.cashCents,initial+purse+contract+dupCash-gear-home-props-basic);
   assert.equal(s.equipment!.points,earnedPP-spentPP);
   assert.ok(validEquipment(s));
   if(m%12===0||[47,71,143].includes(m)){const r=deserializeDelta(serializeDelta(s));assert.ok(r);s=r;}
   if([23,47,71,95,143,horizon-1].includes(m))checkpoints.push({...(process.argv.includes('--save-size')?{saveBytes:Buffer.byteLength(serializeDelta(s))}:{}),...(sporting?{firstWin,firstWinMs,firstTitleMs,crownMs,eligibleMs,eliteMs,objectiveStats:{...objectiveStats},axisActions,axisSuccess,bridgeMatches,talentActions,talentXp,rivalName:rival.name,rivalAxes:rival.axes,partnerId:s.athlete.selectedPartnerId,signature:s.equipped??null,frame:s.equipment!.equipped,clockMs:s.clockMs}:{}),accessorySwitches,firstFunctional,fullKit,firstAccessoryLegend,accessories:ownedAccessories(s),access:{...access},kit:s.athleteKit?.active,kitBonus:kitBonus(s),effective:effectiveAxes(s),initialAxes,tailAnyNew:lastAnyNew?m+1-lastAnyNew:m+1,sets:m+1,first,crown,eligible,elite,streak,maxLoss,preCrownMaxLoss,loss20,purse,contract,dupCash,gear,home,props,basic,cash:s.athlete.economy.cashCents,earned:s.athlete.economy.lifetimeEarnedCents,axes:s.athlete.axes,allHome,firstUseful,firstRare,firstDesired,firstTour,allRare,allTour,allCollection,sportCases,rareEligible,tourEligible,forced,rareForced,tourForced,newSport,dupSport,ppNew,ppDup,switches,trainingStarts,trainingMinutes,coachStarts,reviewStarts,gearActions,pointBuys,earnedPP,spentPP,points:s.equipment!.points,owned:s.equipment!.owned,gearLevel:s.gearLevel,maxNewGap,tailWithoutNew:lastNew?m+1-lastNew:m+1,preCrownTour,eliteAttempts,eliteWins});
  }
  rows.push({arm,engagement,build,seed,now,checkpoints,entitlements,newSetSeq,...(telemetry?{diagnostics}:{}),...(mastery?{masteryRows,finalTour:s.tour,arenaMastery:s.arenaMastery}: {})});
 }
}
console.log(JSON.stringify({horizon,...(sporting?{sportingEngine:rpg?'causal_v4':net?'causal_v3':p0?'causal_p0':calibrated?'causal_v2':causal?'causal_v1':'baseline',cohort:xiFresh?'xi-fresh':fresh?'fresh':heldout?'heldout':'original',...(mastery?{mastery:true}:{}),...(bridge?{bridge:true}:{}),...(adaptive?{adaptive:true}:{}),...(rpg?{model:rpgC?'C':'A',allocation:t0?'T0':'T1'}:{}),...(adaptiveLow?{adaptiveLow:true}:{})}:{}),rows,profiles,allocation,gradeResults},null,2));
