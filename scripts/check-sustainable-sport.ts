import assert from 'node:assert/strict';
import {initializeFunctionalWorld} from '../src/experimental/v10d/career';
import {initializeEquipment,openEquipmentCase,buyPointCase,availablePool,equipFrame} from '../src/experimental/v10b/rewards';
import {CASE_POINT_PRICE,FRAMES} from '../src/experimental/v10b/catalog';
import {initializeDevelopment,startHomeProgram} from '../src/experimental/v10c/development';
import {advanceDelta,buyHomeTrainingEquipment,canPlayChampion,createDelta,deltaRival,deltaEliteUnlocked,deltaTourAllowedPlans,improveDeltaAxis,prepareDeltaMatch,settleDeltaMatch,startDeltaTour,chooseDeltaPerk,selectDeltaSide,enablePostTitleResearch,type DeltaArenaEvent} from '../src/experimental/w19/deltaEngine';
import {getRivalProfile} from '../src/core/match/rivalProfiles';
import {PARTNERS_CATALOG} from '../src/content/catalogs/gameCatalog';
import {serializeDelta,deserializeDelta} from '../src/experimental/w19/deltaStorage';
import type {PrimaryAxisId} from '../src/core/types';
import type {MatchPlan} from '../src/core/match/rallyTrace';
const axes=['power','agility','control'] as const;
const cups=['glass','overhead','precision'] as const;
const plans:Record<PrimaryAxisId,MatchPlan>={power:'net_pressure',agility:'patient_defense',control:'balanced'};
const arm=process.argv[2]??'F';
const count=Number(process.argv[3]??12);
const limit=Number(process.argv[4]??96);
const rows=[];
for(const policy of ['free','free-training','power','agility','control','hybrid'] as const){
 for(let n=0;n<count;n++){
  let s=initializeFunctionalWorld(initializeDevelopment(initializeEquipment(createDelta(1796600000000+n,(['cafe_runner','club_intern','weekend_recreational'] as const)[n%3]))));
  if(arm==='arena')s=enablePostTitleResearch(s);
  let first=0,crown=0,allCups=0,eliteEligible=0,eliteFirst=0,streak=0,maxStreak=0,qualificationSets=0,postTitleQualification=0,eliteSets=0,eliteWins=0,train=0,spend=0,streak10=0,streak20=0,adapt=0;
  const lossesByRival:Record<string,number>={};
  const checkpoints=[];
  for(let m=0;m<limit;m++){
   const focus:PrimaryAxisId=policy==='free'||policy==='free-training'||policy==='hybrid'?axes[m%3]!:policy;
   // A reversible choice policy, not stat grants or a change to match RNG.
   const adaptive=(arm==='recovery'||arm==='equal-recovery')&&policy!=='free'&&streak>=3;
   const weakest=axes.reduce((a,b)=>s.athlete.axes[a]<=s.athlete.axes[b]?a:b);
   const axis=adaptive?weakest:focus;
   if(adaptive)adapt++;
   if(policy!=='free'&&m%4===0){
    const before=s.athlete.economy.cashCents;
    if(policy!=='free-training')s=buyHomeTrainingEquipment(s,arm==='equal-recovery'?focus:axis);
    spend+=before-s.athlete.economy.cashCents;
    s=advanceDelta(startHomeProgram(s,arm==='equal-recovery'?focus:axis,true),s.clockMs+300000);train+=5;
   }
   if(s.cleared===4&&s.arenaMedals?.length===3&&!s.tour?.active)s=startDeltaTour(s,'styles',deltaEliteUnlocked(s));
   const champion=canPlayChampion(s);
   const event:DeltaArenaEvent|undefined=champion&&s.cleared===4?(s.tour?.active?cups.find(e=>!s.tour!.active!.rounds.some(r=>r.event===e)):cups.find(e=>!s.arenaMedals?.includes(e))??cups[m%3]):undefined;
   const elite=Boolean(event&&s.tour?.active?.elite);
   if(!champion){qualificationSets++;if(s.cleared===4)postTitleQualification++;}
   const rival=deltaRival(s,champion,'club',event,elite);
   const recommended=getRivalProfile(rival.name,rival.axes).recommendedPlan;
   if(arm==='recovery'&&s.cleared&&policy!=='free'){
     const partner=PARTNERS_CATALOG[s.athlete.selectedPartnerId]!;
     s=selectDeltaSide(s,partner.preferredSide==='left'?'right':'left');
     if(s.learned.includes(focus)||s.xp>=30&&s.athlete.axes[focus]>=(focus==='control'?6:5)&&s.athlete.axes[focus]>=8)s=chooseDeltaPerk(s,focus);
   }
   const plan=adaptive||policy==='free'||policy==='free-training'||policy==='hybrid'?recommended:plans[focus];
   const allowed=event&&s.tour?.active?deltaTourAllowedPlans(s.tour,event):[];
   const tactic=arm==='recovery'&&allowed.includes(recommended)?recommended:allowed[0]??plan;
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
   s=improveDeltaAxis(s,axis);
   const frame=[...s.equipment!.owned].sort((a,b)=>FRAMES[b].axes[focus]-FRAMES[a].axes[focus])[0]!;
   s=equipFrame(s,frame);
   if(m===95||m===limit-1)checkpoints.push({set:m+1,first,crown,allCups,eliteEligible,eliteFirst,maxStreak,streak10,streak20,qualificationSets,postTitleQualification,eliteSets,eliteWins,train,spend,adapt,wins:s.wins,axes:s.athlete.axes,gear:s.equipment!.equipped,partner:s.athlete.selectedPartnerId,lossesByRival:{...lossesByRival}});
   if(m%12===0){const restored=deserializeDelta(serializeDelta(s));assert.ok(restored);s=restored;}
  }
  rows.push({policy,seed:n,checkpoints});
 }
}
console.log(JSON.stringify({arm,count,limit,rows},null,2));
