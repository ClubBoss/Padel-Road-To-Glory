import { readFileSync } from 'node:fs';
import { decodeCandidate } from '../src/experimental/liveSettlement/candidateSave';
import { applyRpg } from '../src/lib/legacies/progression';
import { enablePostTitleResearch } from '../src/experimental/w19/deltaEngine';
import { CONVERGENCE_SCALE, setupBuilds, sportingSetupFromCareer } from '../src/experimental/livePractice/sportingSetup';
import { BO3_RPG_VERSION, bo3SetSetup } from '../src/experimental/liveSettlement/bo3Proof';
import { playLiveSet } from '../src/experimental/liveSettlement/driver';
import { verifyLiveRecord } from '../src/experimental/liveSettlement/record';

const s = decodeCandidate(readFileSync(process.argv[2]!, 'utf8'));
if (!s?.rpg) throw Error('qualifier');
const stage = enablePostTitleResearch(s.delta);
const cohort = process.argv[3] === 'heldout' ? [4,5,6,7] : [1,2,3];
const tactics = ['balanced','net_pressure','patient_defense'] as const;
const style = process.argv[4] === 'assist' ? 'assist' : 'idle';
for (const tactic of tactics) {
 const base = applyRpg(sportingSetupFromCareer(stage,tactic,{arenaEvent:'overhead'})!,s.rpg);
 console.log(JSON.stringify({tactic,style,cohort,athletes:base.athletes.map(x=>x.effective),kernel:setupBuilds(base,CONVERGENCE_SCALE)}));
 for (const season of cohort) {
  const setup={...base,seed:base.seed+':legacy-rpg-v2:'+season+':overhead'};
  const legs=[];
  for (const ordinal of [0,1,2] as const) {
   const rec=playLiveSet(bo3SetSetup(setup,ordinal,BO3_RPG_VERSION),CONVERGENCE_SCALE,style);
   const verified=verifyLiveRecord(rec);
   if (!verified.ok) throw Error('unverified');
   const reasons:Record<string,number>={}, strokes:Record<string,number>={};
   for (const point of verified.points){
    const key=point.result.winner+':'+point.result.reason; reasons[key]=(reasons[key]??0)+1;
    for(const e of point.events)if(e.kind==='stroke'){
     const k=JSON.stringify(e).match(/"(alex|mateo|mia|leo)"/)?.[1]??'unknown';
     strokes[k]=(strokes[k]??0)+1;
    }
   }
   legs.push({winner:rec.outcome.winner,score:rec.outcome.finalScore,verified:rec.matchId,reasons,strokes});
   if (legs.filter(r=>r.winner===rec.outcome.winner).length===2) break;
  }
  console.log(JSON.stringify({tactic,season,legs}));
 }
}
