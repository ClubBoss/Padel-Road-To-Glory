// Accelerated explicit-action fixtures, NOT measured player sessions or retention.
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createDelta,advanceDelta,collectDelta,incomeRate,incomeCapacity,canPlayChampion,playDeltaMatch,prepareDeltaMatch,settleDeltaMatch,buyDeltaGear,improveDeltaHome,startDeltaStudy,startDeltaTraining,buyDeltaCoaching,deltaTourUnlocked,DELTA_ARENA_EVENTS,DELTA_CAP_MS} from '../src/experimental/w19/deltaEngine.ts';
import {applyGuided,homeQuote} from '../src/experimental/v8a/progression.ts';
import {createInitialLedger} from '../src/core/economy/ledger.ts';
const T=1765100000000,DAY=86400000;
const strategies=['gear','home','preparation','balanced'];
const reports=[];
function train(s){for(let i=0;i<90;i++){const n=applyGuided(s,'balanced');if(n===s)break;s=n;}return s;}
function invest(s,strategy,gearAllowed){
  if(strategy==='home'&&homeQuote(s).available)return improveDeltaHome(s);
  if(strategy==='preparation'&&deltaTourUnlocked(s)){const n=buyDeltaCoaching(s,'control');if(n!==s)return n;}
  if(strategy==='balanced'&&s.housing<2&&homeQuote(s).available)return improveDeltaHome(s);
  if(gearAllowed){const n=buyDeltaGear(s,strategy==='gear'?5:1);if(n!==s)return n;}
  if(strategy!=='gear'&&homeQuote(s).available)return improveDeltaHome(s);
  return s;
}
function match(s){
  const champ=canPlayChampion(s);
  if(champ&&s.cleared===4){
    const event=DELTA_ARENA_EVENTS.find(e=>!s.arenaMedals?.includes(e))??DELTA_ARENA_EVENTS[s.titles%3];
    return settleDeltaMatch(prepareDeltaMatch(s,true,'balanced',event),'balanced');
  }
  return playDeltaMatch(s,champ,'balanced');
}
function snapshot(s,day,meta){
  const ledger=s.athlete.economy;
  return {day,cashCents:ledger.cashCents,bankCents:s.bankCents,earnedCents:ledger.lifetimeEarnedCents,spentCents:ledger.lifetimeSpentCents,gear:s.gearLevel,housing:s.housing,axes:s.athlete.axes,xp:s.xp,wins:s.wins,sets:s.matchSeq,titles:s.titles,cleared:s.cleared,rateCentsPerHour:incomeRate(s),...meta};
}
for(const strategy of strategies)for(const minutes of [15,60])for(const reducedGear of [false,true]){
  let s=createDelta(T),prizes=0;
  const checkpoints=[];
  const sets=minutes===15?2:6;
  for(let day=1;day<=90;day++){
    const start=T+(day-1)*DAY;
    s=collectDelta(advanceDelta(s,start));
    for(let j=0;j<sets;j++){
      const tick=start+Math.floor(j*minutes*60000/sets);
      s=train(collectDelta(advanceDelta(s,tick)));
      s=invest(s,strategy,!reducedGear||day%2===1);
      s=startDeltaStudy(s);
      if(strategy==='preparation'||strategy==='balanced')s=startDeltaTraining(s,'control');
      s=advanceDelta(s,tick+120000);
      const old=s.matchSeq;s=match(train(s));if(s.matchSeq>old)prizes+=s.last.cashCents;
    }
    s=collectDelta(advanceDelta(s,start+minutes*60000));
    if(day===1)s=collectDelta(advanceDelta(s,start+3600000));
    if([1,7,30,90].includes(day))checkpoints.push(snapshot(s,day,{prizesCents:prizes,shadowPrizeDelta20PctCents:Math.round(prizes*0.2)}));
  }
  reports.push({strategy,minutes,setsPerDay:sets,reducedGear,checkpoints});
}
let zero=createDelta(T);zero={...zero,athlete:{...zero.athlete,economy:createInitialLedger(0)}};
const recover=playDeltaMatch(zero,false,'balanced');
assert.ok(recover.athlete.economy.cashCents>0);
const offline=advanceDelta(recover,recover.clockMs+48*3600000);
assert.ok(offline.bankCents<=incomeCapacity(recover));
assert.equal(offline.matchSeq,recover.matchSeq);
assert.equal(advanceDelta(offline,offline.clockMs),offline);
const projections=[0,600,1200,2400,4200,6000].map(rate=>({rateCentsPerHour:rate,oneHourCents:rate,oneReturnPerDay7:rate*8*7,oneReturnPerDay30:rate*8*30,oneReturnPerDay90:rate*8*90,one48hReturn:rate*8}));
const result={status:'PASS',assumptions:'Same initial seed; explicit simulated sets; one daily collection with 8h away cap; 2 or 6 sets per session; 2min preparation per set; XP spent on weakest attribute; no automatic real play; no loot implemented; reducedGear skips purchases on even days; shadow prize delta +/-20% is non-reinvested arithmetic, not simulation.',checkpoints:'day 1 is 1h; days 7,30,90 at end of scheduled session',repeatedLossFloor:{club10OrdinaryLossesCents:6000,club10OrdinaryLossesXP:120,club10ChampionLossesCents:16000,club10ChampionLossesXP:200,note:'Arithmetic lower bound conditioned on already qualifying for champion matches; not forced outcomes.'},zeroCashRecovery:{cashCents:recover.athlete.economy.cashCents,xp:recover.xp},offline:{elapsed48h:48*3600000,capMs:DELTA_CAP_MS,bankCents:offline.bankCents,matchSeq:offline.matchSeq},projections,reports};
await mkdir('artifacts/masterclass-v8a',{recursive:true});
await writeFile('artifacts/masterclass-v8a/economy.json',JSON.stringify(result,null,2));
