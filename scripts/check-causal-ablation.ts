import {readFileSync} from 'node:fs';
import {createSportFirst} from '../src/experimental/v10g/sportFirst';
import {simulatePracticeMatch} from '../src/core/match/practiceMatch';
import type {PrimaryAxes} from '../src/core/types';
const d=JSON.parse(readFileSync('docs/evidence/causal-sport/career-baseline.json','utf8'));
const rows=[];
for(const r of d.rows.filter((x:any)=>x.arm==='K'&&x.engagement==='ordinary'))for(const c of r.checkpoints.filter((x:any)=>[24,72,144].includes(x.sets))){
 const s=createSportFirst(r.now,true,true).athlete;
 const athlete={...s,axes:c.effective as PrimaryAxes,selectedPartnerId:c.partnerId,readiness:{energy:80,nutrition:80,morale:80,fatigue:0}};
 for(const arm of ['legacy','indexed','v1','share','effects'] as const){
  let wins=0,points=0,won=0,causalPoints=0;const bySeed=[];
  for(let i=0;i<128;i++){
   const m=simulatePracticeMatch(athlete,'ablation:'+r.now+':'+c.sets+':'+i,{name:c.rivalName,axes:c.rivalAxes},'balanced','balanced',true,undefined,false,arm==='legacy'||arm==='indexed'?undefined:'causal_v1',arm==='indexed'||arm==='share'||arm==='effects'?arm:undefined);
   wins+=Number(m.winner==='player_pair');points+=m.events.length;won+=m.events.filter(e=>e.winningPair==='player_pair').length;causalPoints+=m.events.filter(e=>e.causalExchange).length;bySeed.push(Number(m.winner==='player_pair'));
  }
  rows.push({arm,build:r.build,seed:r.seed,sets:c.sets,seeds:128,wins,points,won,causalPoints,bySeed});
 }
}
console.log(JSON.stringify(rows));
