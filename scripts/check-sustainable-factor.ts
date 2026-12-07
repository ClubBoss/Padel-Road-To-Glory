import assert from 'node:assert/strict';
import {initializeFunctionalWorld} from '../src/experimental/v10d/career';
import {initializeEquipment,openEquipmentCase,buyPointCase,availablePool,equipFrame} from '../src/experimental/v10b/rewards';
import {CASE_POINT_PRICE,FRAMES} from '../src/experimental/v10b/catalog';
import {suggestDevelopmentAxis} from '../src/experimental/v10c/developmentResearch';
import {initializeDevelopment,startHomeProgram} from '../src/experimental/v10c/development';
import {advanceDelta,buyDeltaGear,gearLimit,inviteDeltaTrial,switchDeltaPartner,canPlayChampion,createDelta,deltaRival,deltaEliteUnlocked,deltaTourAllowedPlans,improveDeltaAxis,prepareDeltaMatch,settleDeltaMatch,startDeltaTour,selectDeltaSide,type DeltaArenaEvent} from '../src/experimental/w19/deltaEngine';
import {getRivalProfile} from '../src/core/match/rivalProfiles';
import {PARTNERS_CATALOG} from '../src/content/catalogs/gameCatalog';
import {serializeDelta,deserializeDelta} from '../src/experimental/w19/deltaStorage';
import type {PrimaryAxisId} from '../src/core/types';
import type {MatchPlan} from '../src/core/match/rallyTrace';
const axes=['power','agility','control'] as const;
const cups=['glass','overhead','precision'] as const;
const plans:Record<PrimaryAxisId,MatchPlan>={power:'net_pressure',agility:'patient_defense',control:'balanced'};
const arm=process.argv[2]??'raw';
const count=Number(process.argv[3]??16);
const limit=Number(process.argv[4]??144);
const rows=[];
for(const policy of ['power','agility','control','hybrid'] as const){
 for(let n=0;n<count;n++){
  let s=initializeFunctionalWorld(initializeDevelopment(initializeEquipment(createDelta(1796600000200+n,(['cafe_runner','club_intern','weekend_recreational'] as const)[n%3]))));
  const intended=policy==='control'?'partner_mateo':policy==='power'?'partner_sofia':policy==='agility'?'partner_lucas':s.athlete.selectedPartnerId;
  let first=0,crown=0,allCups=0,eliteEligible=0,eliteFirst=0,streak=0,maxStreak=0,qualificationSets=0,postTitleQualification=0,eliteSets=0,eliteWins=0,train=0,trainingStarts=0,xpSpent=0,spend=0,streak10=0,streak20=0,adapt=0;
  const lossesByRival:Record<string,number>={};
  const checkpoints=[];
  for(let m=0;m<limit;m++){
   const focus:PrimaryAxisId=policy==='hybrid'?axes[m%3]!:policy;
   // A reversible choice policy, not stat grants or a change to match RNG.
   const adaptive=['guide','gear','gear15','gear25','pair'].includes(arm)&&streak>=3;
   const axis=arm==='raw'?focus:suggestDevelopmentAxis(s.athlete.axes,focus,['guide','gear','gear15','gear25','pair'].includes(arm)?'guided':'cap',streak)??focus;
   if(adaptive)adapt++;
   if(m%4===0){
    const gearTarget=arm==='gear15'?15:['gear25','cap25'].includes(arm)?25:35;
    const before=s.athlete.economy.cashCents;
    if(['gear','gear15','gear25','cap25','pair'].includes(arm)&&s.gearLevel<Math.min(gearTarget,gearLimit(s)))s=buyDeltaGear(s,Math.min(gearTarget,gearLimit(s))-s.gearLevel);
    spend+=before-s.athlete.economy.cashCents;
    const started=startHomeProgram(s,axis,true);trainingStarts+=Number(started!==s);
     s=advanceDelta(started,s.clockMs+300000);train+=5;
   }
   if(s.cleared===4&&s.arenaMedals?.length===3&&!s.tour?.active)s=startDeltaTour(s,'styles',deltaEliteUnlocked(s));
   const champion=canPlayChampion(s);
   const event:DeltaArenaEvent|undefined=champion&&s.cleared===4?(s.tour?.active?cups.find(e=>!s.tour!.active!.rounds.some(r=>r.event===e)):cups.find(e=>!s.arenaMedals?.includes(e))??cups[m%3]):undefined;
   const elite=Boolean(event&&s.tour?.active?.elite);
   if(!champion){qualificationSets++;if(s.cleared===4)postTitleQualification++;}
   const rival=deltaRival(s,champion,'club',event,elite);
   const recommended=getRivalProfile(rival.name,rival.axes).recommendedPlan;
   if(arm==='pair'&&s.cleared){
     if(s.athlete.selectedPartnerId!==intended){
       if(s.athlete.story.pairHistory?.[intended]?.played)s=switchDeltaPartner(s,intended);
       else if(!champion&&!s.trialPartner)s=inviteDeltaTrial(s,intended);
     }
     const id=!champion&&s.trialPartner?s.trialPartner:s.athlete.selectedPartnerId;
     s=selectDeltaSide(s,PARTNERS_CATALOG[id]!.preferredSide==='left'?'right':'left');
   }
   const plan=adaptive||policy==='hybrid'?recommended:plans[focus];
   const allowed=event&&s.tour?.active?deltaTourAllowedPlans(s.tour,event):[];
   const tactic=allowed[0]??plan;
   const before=s;
   s=settleDeltaMatch(prepareDeltaMatch(s,champion,plan,event,elite),tactic);
   assert.equal(s.matchSeq,before.matchSeq+1);
   assert.equal(s.athlete.economy.cashCents-before.athlete.economy.cashCents,s.last!.cashCents);
   assert.equal(s.xp-before.xp,s.last!.xp);
   const won=s.last!.match.winner==='player_pair';
   if(elite){eliteSets++;eliteWins+=Number(won);}
   if(!won)lossesByRival[rival.name]=(lossesByRival[rival.name]??0)+1;
   streak=won?0:streak+1;maxStreak=Math.max(maxStreak,streak);
   if(streak===10)streak10++;if(streak===20)streak20++;
   if(s.cleared>0&&!first)first=s.matchSeq;
   if(s.cleared===4&&!crown)crown=s.matchSeq;
   if(s.arenaMedals?.length===3&&!allCups)allCups=s.matchSeq;
   if(deltaEliteUnlocked(s)&&!eliteEligible)eliteEligible=s.matchSeq;
   if((s.tour?.eliteCompleted?.styles??0)>0&&!eliteFirst)eliteFirst=s.matchSeq;
   for(const c of s.equipment!.cases.filter(c=>!c.receipt))s=openEquipmentCase(s,c.id);
   if(s.equipment!.points>=CASE_POINT_PRICE)s=buyPointCase(s,s.equipment!.revision,availablePool(s));
   const xpBefore=s.xp;s=improveDeltaAxis(s,axis);xpSpent+=xpBefore-s.xp;
   const frame=[...s.equipment!.owned].sort((a,b)=>FRAMES[b].axes[focus]-FRAMES[a].axes[focus])[0]!;
   s=equipFrame(s,frame);
   if(m===95||m===limit-1)checkpoints.push({set:m+1,first,crown,allCups,eliteEligible,eliteFirst,maxStreak,streak10,streak20,qualificationSets,postTitleQualification,eliteSets,eliteWins,train,trainingStarts,xpSpent,spend,gearLevel:s.gearLevel,adapt,wins:s.wins,axes:s.athlete.axes,gear:s.equipment!.equipped,partner:s.athlete.selectedPartnerId,lossesByRival:{...lossesByRival}});
   if(m%12===0){const restored=deserializeDelta(serializeDelta(s));assert.ok(restored);s=restored;}
  }
  rows.push({policy,seed:n,checkpoints});
 }
}
console.log(JSON.stringify({arm,count,limit,rows},null,2));
