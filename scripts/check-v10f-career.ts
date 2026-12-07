import assert from 'node:assert/strict';
import {initializeFunctionalWorld, initializeIntegratedWorld, ELITE_CASE_CAP} from '../src/experimental/v10d/career';
import {initializeEquipment, openEquipmentCase, buyPointCase, availablePool, equipFrame} from '../src/experimental/v10b/rewards';
import {CASE_POINT_PRICE, FRAMES} from '../src/experimental/v10b/catalog';
import {initializeDevelopment, startHomeProgram} from '../src/experimental/v10c/development';
import {advanceDelta, buyHomeTrainingEquipment, canPlayChampion, createDelta, deltaRival, deltaFrontier, deltaEliteUnlocked, deltaTourAllowedPlans, improveDeltaAxis, incomeCapacity, prepareDeltaMatch, settleDeltaMatch, startDeltaTour, type DeltaState, type DeltaArenaEvent} from '../src/experimental/w19/deltaEngine';
import {getRivalProfile} from '../src/core/match/rivalProfiles';
import {serializeDelta, deserializeDelta} from '../src/experimental/w19/deltaStorage';
import type {PrimaryAxisId} from '../src/core/types';
import type {MatchPlan} from '../src/core/match/rallyTrace';

const axes=['power','agility','control'] as const;
const cups=['glass','overhead','precision'] as const;
const plans:Record<PrimaryAxisId,MatchPlan>={power:'net_pressure',agility:'patient_defense',control:'balanced'};
const seed=1796600000000;
const rows=[];
const rules=process.argv[2]??'E';
for(const policy of ['free','free-training','power','agility','control','hybrid'] as const){
 {
  const totals={wins:0,sets:0,firstTitle:0,firstTitleSetSum:0,crown:0,crownSetSum:0,allCups:0,eliteTours:0,eliteCases:0,allRare:0,cases:0,ppPurchases:0,trainingStarts:0,trainingMinutes:0,distinctWins:0,qualifyingRepeatedWins:0,stalledTarget:0,ownedRare:0,trainingSpend:0,cashEarned:0,cashSpent:0,seriesLosses:0,losses:0,longestLossStreak:0,traceStrokes:0,firstWinSetSum:0,actions:0,gearProfiles:{} as Record<string,number>};
  for(let n=0;n<12;n++){
   let s=initializeDevelopment(initializeEquipment(createDelta(seed+n,(['cafe_runner','club_intern','weekend_recreational'] as const)[n%3])));
   s=rules==='E'||rules==='E-short'?initializeIntegratedWorld(s):initializeFunctionalWorld(s);
   const startCash=s.athlete.economy.lifetimeEarnedCents;
   let first=0,crown=0,streak=0;
   for(let m=0;m<96;m++){
    const axis:PrimaryAxisId=policy==='free'||policy==='free-training'||policy==='hybrid'?axes[m%3]!:policy;
    if(policy!=='free'&&m%4===0){
     const before=s;
     if(policy!=='free-training')s=buyHomeTrainingEquipment(s,axis);
     totals.trainingSpend+=before.athlete.economy.cashCents-s.athlete.economy.cashCents;
     // Equal five-minute input: five short E programs vs one F program.
     // E extended comparator has the same five-minute opportunity but cannot finish
     // its 30-minute program in that interval. Advance equal elapsed time for all.
     if(rules==='E-short'){
      for(let i=0;i<5;i++){const started=startHomeProgram(s,axis);totals.trainingStarts+=Number(started!==s);s=advanceDelta(started,s.clockMs+60000);}
     } else {
      const started=startHomeProgram(s,axis,true);totals.trainingStarts+=Number(started!==s);s=advanceDelta(started,s.clockMs+300000);
     }
     totals.trainingMinutes+=5;
    }
    if(s.cleared===4&&s.arenaMedals?.length===3&&!s.tour?.active){
      s=startDeltaTour(s,'styles',deltaEliteUnlocked(s));
    }
    const champion=canPlayChampion(s);
    const event:DeltaArenaEvent|undefined=champion&&s.cleared===4?(s.tour?.active?cups.find(e=>!s.tour!.active!.rounds.some(r=>r.event===e)):cups.find(e=>!s.arenaMedals?.includes(e))??cups[m%3]):undefined;
    const elite=Boolean(event&&s.tour?.active?.elite);
    const chosen=!champion&&(rules==='F-choice'||rules==='F-distinct')?deltaFrontier(s).ordinaryRivals.find(r=>!s.world!.rivals[r.name]?.won)?.name:undefined;
    const r=deltaRival(s,champion,'club',event,elite,chosen);
    const plan=policy==='free'||policy==='free-training'||policy==='hybrid'?getRivalProfile(r.name,r.axes).recommendedPlan:plans[axis];
    const tactic=event&&s.tour?.active?deltaTourAllowedPlans(s.tour,event)[0]??plan:plan;
    const before=s;
    s=settleDeltaMatch(prepareDeltaMatch(s,champion,plan,event,elite,chosen),tactic);
    assert.equal(s.matchSeq,before.matchSeq+1);
    assert.equal(s.athlete.economy.cashCents-before.athlete.economy.cashCents,s.last!.cashCents);
    assert.equal(s.xp-before.xp,s.last!.xp);
    assert.ok(s.athlete.economy.cashCents>=0&&s.bankCents<=incomeCapacity(s));
    totals.sets++;const won=s.last!.match.winner==='player_pair';totals.wins+=Number(won);
    if(won&&!champion){totals.distinctWins+=Number(!before.world!.rivals[r.name]?.won);totals.qualifyingRepeatedWins+=Number(before.localWins<2&&!!before.world!.rivals[r.name]?.won);}
    totals.losses+=Number(!won);streak=won?0:streak+1;totals.longestLossStreak=Math.max(totals.longestLossStreak,streak);
    totals.traceStrokes+=s.last!.match.events.reduce((n,e)=>n+(e.rally?.strokes.length??0),0);
    if(s.wins===1&&won)totals.firstWinSetSum+=s.matchSeq;
    totals.actions+=1;
    if(s.world?.lastSeries?.seq===s.matchSeq&&s.world.lastSeries.lost===2)totals.seriesLosses++;
    if(s.cleared>0&&!first){first=s.matchSeq;totals.firstTitle++;totals.firstTitleSetSum+=first;}
    if(s.cleared===4&&!crown){crown=s.matchSeq;totals.crown++;totals.crownSetSum+=crown;}
    for(const c of s.equipment!.cases.filter(c=>!c.receipt))s=openEquipmentCase(s,c.id);
    if(s.equipment!.points>=CASE_POINT_PRICE)s=buyPointCase(s,s.equipment!.revision,availablePool(s));
    s=improveDeltaAxis(s,axis);
    const frame=[...s.equipment!.owned].sort((a,b)=>FRAMES[b].axes[axis]-FRAMES[a].axes[axis])[0]!;
    s=equipFrame(s,frame);
    totals.gearProfiles[frame]=(totals.gearProfiles[frame]??0)+1;
    const restored=deserializeDelta(serializeDelta(s));assert.ok(restored);s=restored as DeltaState;
   }
   totals.allCups+=Number(s.arenaMedals?.length===3);
   totals.eliteTours+=(s.tour?.eliteCompleted?.styles??0)+(s.tour?.eliteCompleted?.mastery??0);
   const earned=s.equipment!.cases.filter(c=>c.id.startsWith('milestone:elite:')).length;
   assert.ok(earned<=ELITE_CASE_CAP);
   totals.eliteCases+=earned;
   totals.cases+=s.equipment!.cases.filter(c=>c.seq!==undefined).length;
   totals.ppPurchases+=s.equipment!.purchases;
   totals.allRare+=Number(['placement','overhead','kingfisher'].every(id=>s.equipment!.discovered.includes(id as keyof typeof FRAMES)));
   totals.ownedRare+=Number(['placement','overhead','kingfisher'].every(id=>s.equipment!.owned.includes(id as keyof typeof FRAMES)));
   totals.stalledTarget+=Number(s.equipment!.points<CASE_POINT_PRICE&&!s.equipment!.owned.includes('kingfisher'));
   totals.cashEarned+=s.athlete.economy.lifetimeEarnedCents-startCash;
   totals.cashSpent+=s.athlete.economy.lifetimeSpentCents;
  }
  rows.push({policy,rules,...totals});
 }
}
console.log(JSON.stringify({seedsPerPolicy:12,setsPerCareer:96,rows},null,2));
