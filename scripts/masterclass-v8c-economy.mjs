// Natural starts, scripted time and decisions, no human retention inference.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {createDelta,advanceDelta,collectDelta,playDeltaMatch,canPlayChampion,buyDeltaGear,improveDeltaHome,improveDeltaEdition,equipDeltaEdition,startDeltaStudy,incomeRate,incomeCapacity} from '../src/experimental/w19/deltaEngine.ts';
import {applyGuided,homeQuote} from '../src/experimental/v8a/progression.ts';
import {applyEarnedPrize,enableLoot,lootState,resolvePrizeChoice,deserializeLoot} from '../src/experimental/v8b/earnedLoot.ts';
import {serializeDelta} from '../src/experimental/w19/deltaStorage.ts';
const seeds=[1764980000000,1764980000001,1764980000002,1764980000003];
const modes=['cash','direct','choice-cash','choice-gear'],policies=['gear','home','balanced'],journeys=[];
function snapshot(s,day){return{day,cash:s.athlete.economy.cashCents,xp:s.xp,axes:s.athlete.axes,gear:s.gearLevel,home:s.housing,workshop:s.workshop,wins:s.wins,sets:s.matchSeq,titles:s.titles,rate:incomeRate(s),prizes:lootState(s)?.prizes??[]};}
for(const seed of seeds)for(const policy of policies)for(const mode of modes){
  let s=createDelta(seed);const m=mode==='direct'?'direct':mode.startsWith('choice')?'choice':undefined;
  if(m)s=enableLoot(s,m);const checkpoints=[];
  for(let day=1;day<=90;day++){
    s=collectDelta(advanceDelta(s,seed+(day-1)*86400000));
    for(let j=0;j<3;j++){
      s=collectDelta(advanceDelta(startDeltaStudy(s),s.clockMs+300000));
      for(let k=0;k<90;k++){const n=applyGuided(s,'balanced');if(n===s)break;s=n;}
      if((policy==='home'||policy==='balanced')&&homeQuote(s).available)s=improveDeltaHome(s);
      else {const n=buyDeltaGear(s,1);if(n===s&&homeQuote(s).available)s=improveDeltaHome(s);else s=n;}
      if(s.cleared>=2){const target=policy==='gear'?'overhead':'placement';const n=improveDeltaEdition(s,target);if(n!==s)s=n;if(s.workshop?.[target]!==undefined)s=equipDeltaEdition(s,target);}
      const old=s;s=applyEarnedPrize(s,playDeltaMatch(s,s.cleared<4&&canPlayChampion(s),'balanced'));
      assert.equal(s.matchSeq,old.matchSeq+1);
      for(const p of lootState(s)?.prizes??[])if(p.choice==='pending')s=resolvePrizeChoice(s,p.id,mode==='choice-gear'?'gear':'cash');
      assert.ok(s.athlete.economy.cashCents>=0);assert.ok(s.xp>=0);
    }
    if([1,7,30,90].includes(day)){
      if(m)assert.deepEqual(deserializeLoot(serializeDelta(s),m),s);
      checkpoints.push(snapshot(s,day));
    }
  }
  const away=advanceDelta(s,s.clockMs+48*3600000);assert.ok(away.bankCents<=incomeCapacity(s));assert.equal(away.matchSeq,s.matchSeq);
  journeys.push({seed,policy,mode,checkpoints,away48h:away.bankCents,cap:incomeCapacity(s)});
}
const report={status:'PASS',scope:'48 natural-start scripted careers, three explicit sets per simulated day, fixed 5min preparation, 90 days; not time-played or retention evidence.',journeys};
await mkdir('artifacts/masterclass-v8c',{recursive:true});await writeFile('artifacts/masterclass-v8c/economy.json',JSON.stringify(report,null,2));
console.log('V8C_ECONOMY '+JSON.stringify(journeys.map(j=>({seed:j.seed,policy:j.policy,mode:j.mode,final:j.checkpoints.at(-1)}))));
