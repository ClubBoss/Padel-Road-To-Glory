// Fresh-career comparison; deterministic policies, not human or retention evidence.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {createDelta,playDeltaMatch,canPlayChampion,advanceDelta,collectDelta,startDeltaStudy,chooseDeltaPerk,improveDeltaAxis,improveDeltaEdition,equipDeltaEdition,buyDeltaGear,incomeCapacity} from '../src/experimental/w19/deltaEngine.ts';
import {enableLoot,applyEarnedPrize,prizeItem,deserializeLoot} from '../src/experimental/v8b/earnedLoot.ts';
import {serializeDelta} from '../src/experimental/w19/deltaStorage.ts';
const keys=['power','agility','control'];
const policies=[['attack','power','net_pressure','overhead'],['defense','agility','patient_defense','placement'],['control','control','balanced','placement'],['hybrid',null,'balanced',null]];
const seeds=[1764980000000,1764980000001,1764980000002,1764980000003];
const cash=s=>s.athlete.economy.cashCents;
const stripped=s=>Object.fromEntries(Object.entries(s).filter(([key])=>key!=='v8b'));
const snap=s=>({wins:s.wins,tier:s.cleared,cash:cash(s),gear:s.gearLevel,axes:s.athlete.axes,owned:Object.keys(s.workshop??{}).filter(x=>x!=='active'),equipped:s.workshop?.active??'original',prizes:s.v8b?.prizes.length??0,prizeSpend:s.v8b?.prizes.reduce((a,p)=>a+p.spent,0)??0,duplicateRetained:s.v8b?.prizes.reduce((a,p)=>a+p.cashRetained,0)??0});
function step(s,mode,pol){
  const [,preferred,plan,target]=pol;
  s=collectDelta(advanceDelta(startDeltaStudy(s),s.clockMs+300000));
  if(preferred&&!s.learned.includes(preferred))s=chooseDeltaPerk(s,preferred);
  const sorted=[...keys].sort((a,b)=>s.athlete.axes[a]-s.athlete.axes[b]);
  const primary=preferred&&s.athlete.axes[preferred]<s.athlete.axes[sorted[0]]+3?preferred:sorted[0];
  s=improveDeltaAxis(s,primary);s=improveDeltaAxis(s,sorted[0]);
  if(target&&s.cleared>=2&&s.workshop?.[target]===undefined)s=improveDeltaEdition(s,target);
  if(target&&s.workshop?.[target]!==undefined)s=equipDeltaEdition(s,target);
  s=buyDeltaGear(s,1);
  const after=playDeltaMatch(s,s.cleared<4&&canPlayChampion(s),plan);
  assert.equal(after.matchSeq,s.matchSeq+1);
  if(mode==='matched'){
    if(after.last.advanced&&after.cleared>=2){const item=prizeItem('title-'+after.cleared,s.athlete.createdAtMs);if(after.workshop?.[item]===undefined&&after.last.cashCents>=9000)return improveDeltaEdition(after,item);}
    return after;
  }
  return mode==='B0'?after:applyEarnedPrize(s,after);
}
const journeys=[];
for(const pol of policies)for(const seed of seeds){
  let direct=enableLoot(createDelta(seed),'direct'),bag=enableLoot(createDelta(seed),'bag'),matched=createDelta(seed),control=createDelta(seed);
  const checkpoints=[];
  for(let i=1;i<=96;i++){
    direct=step(direct,'direct',pol);bag=step(bag,'bag',pol);matched=step(matched,'matched',pol);control=step(control,'B0',pol);
    assert.deepEqual(stripped(direct),stripped(bag),'B1/B2 functional divergence');
    assert.deepEqual(stripped(direct),matched,'Equivalent direct purchase diverged');
    for(const s of [direct,bag,matched,control])assert.ok(cash(s)>=0);
    if([12,24,48,96].includes(i)){
      assert.deepEqual(deserializeLoot(serializeDelta(direct),'direct'),direct);
      assert.deepEqual(deserializeLoot(serializeDelta(bag),'bag'),bag);
      checkpoints.push({sets:i,B0:snap(control),B1:snap(direct),B2:snap(bag),matchedB0:snap(matched)});
    }
  }
  const before=bag,away=advanceDelta(before,before.clockMs+48*3600000);
  assert.ok(away.bankCents<=incomeCapacity(before));assert.equal(away.matchSeq,before.matchSeq);
  let week=before;for(let i=0;i<7;i++)week=collectDelta(advanceDelta(week,week.clockMs+8*3600000));
  journeys.push({policy:pol[0],seed,checkpoints,away48h:{income:away.bankCents,cap:incomeCapacity(before),sets:away.matchSeq-before.matchSeq},seven8hCollections:cash(week)-cash(before)});
}
const summary=policies.map(([policy])=>{const a=journeys.filter(x=>x.policy===policy).map(x=>x.checkpoints.at(-1));const stat=k=>({meanCash:a.reduce((v,x)=>v+x[k].cash,0)/a.length,totalWins:a.reduce((v,x)=>v+x[k].wins,0),tiers:a.map(x=>x[k].tier),meanPrizes:a.reduce((v,x)=>v+x[k].prizes,0)/a.length});return{policy,B0:stat('B0'),B1:stat('B1'),B2:stat('B2'),matchedB0:stat('matchedB0')}});
const report={status:'PASS',scope:'Fresh starting state, no stat or cash injection. Scripted decisions and simulated time, no human behavior claim.',policy:'5 simulated minutes per explicit set, study and collect, choose perk, up to two axis upgrades, target eligible racket and one original gear upgrade; after fourth career tier ordinary matches only. Matched B0 buys exactly the same rewarded frames; discretionary B0 only buys the chosen frame.',seeds,setsPerJourney:96,journeyCount:journeys.length*4,matchedStateChecks:journeys.length*96*2,summary,journeys};
await mkdir('artifacts/masterclass-v8b',{recursive:true});
await writeFile('artifacts/masterclass-v8b/balance.json',JSON.stringify(report,null,2));
console.log('V8B_BALANCE '+JSON.stringify({...report,journeys:undefined}));
