import {resolveCausalRally} from '../src/core/match/causalRally';
import {simulatePracticeMatch} from '../src/core/match/practiceMatch';
import {createSportFirst} from '../src/experimental/v10g/sportFirst';
import {deltaArenaRival} from '../src/experimental/w19/deltaEngine';
import {FRAMES} from '../src/experimental/v10b/catalog';
import {accessory} from '../src/experimental/v10h/athleteKit';
import {PARTNERS_CATALOG} from '../src/content/catalogs/gameCatalog';
import type {PrimaryAxes} from '../src/core/types';
import type {MatchPlan} from '../src/core/match/rallyTrace';
const base={power:12,agility:12,control:12};
const n=1024;
const axes=['power','agility','control'] as const;
const add=(a:PrimaryAxes,b:PrimaryAxes)=>Object.fromEntries(axes.map(k=>[k,a[k]+b[k]])) as unknown as PrimaryAxes;
const half=(a:PrimaryAxes)=>Object.fromEntries(axes.map(k=>[k,a[k]/2])) as unknown as PrimaryAxes;
const factors=[{id:'base',p:base},{id:'P+4',p:add(base,{power:4,agility:0,control:0})},{id:'A+4',p:add(base,{power:0,agility:4,control:0})},{id:'C+4',p:add(base,{power:0,agility:0,control:4})},
 ...(['club-drive','club-touch','club-blend','overhead','placement','kingfisher'] as const).map(id=>({id,p:add(base,half(FRAMES[id].axes))})),
 ...(['shoe-stable','shoe-swift','grip-rare','grip-attack'] as const).map(id=>({id,p:add(base,half(accessory(id).bonus))})),
 {id:'precision-signature',p:base,signature:{perkId:'perk_precision_lob',baseAxis:12}},{id:'glass-signature',p:base,signature:{perkId:'perk_glass_retriever',baseAxis:12}}];
const eventRows=[];
for(const f of factors)for(const requested of ['lob','glass_return','smash'] as const){
 let attempts=0,success=0,pointWins=0,opportunities=0,wonAfterSuccess=0,forced=0,short=0,closingP=0,closingN=0;
 const paired=[];for(let i=0;i<n;i++){
  const run=(p:PrimaryAxes,signature?:{perkId:string;baseAxis:number})=>resolveCausalRally({seed:'controlled:'+i,index:0,server:'opponent_pair',opening:{version:'return_v1',receivingPair:'player_pair',quality:requested==='smash'?'deep':'short'},requested,player:p,rival:base,condition:0,fatigue:0,chemistry:45,natural:true,signature});
  const x=run(f.p,'signature' in f?f.signature:undefined),r=run(base);
  const a=x.exchange,win=x.winningPair==='player_pair';pointWins+=Number(win);paired.push(Number(win)-Number(r.winningPair==='player_pair'));
  opportunities+=Number(requested==='smash'?Boolean(a.openingLob&&!a.openingLob.success):true);
  if(a.action===requested){attempts++;success+=Number(a.execution.success);wonAfterSuccess+=Number(a.execution.success&&win);forced+=Number(a.finish==='retrieval_failed');short+=Number(a.action==='lob'&&!a.execution.success);if(a.closing){closingP+=a.closing.probability;closingN++;}}
 }
 const mean=paired.reduce((a,b)=>a+b,0)/n;const se=Math.sqrt(paired.reduce((s,x)=>s+(x-mean)**2,0)/(n-1)/n);
 eventRows.push({id:f.id,requested,n,opportunities,attempts,success,pointWins,wonAfterSuccess,forced,short,closingP:closingP/closingN,pairedDifference:mean,paired95:[mean-1.96*se,mean+1.96*se]});
}
const state=createSportFirst(1796600000800,true,true,true);
const rivals=(['glass','overhead','precision'] as const).map(id=>({id,...deltaArenaRival(id)}));
const builds=[{id:'attack',axes:{power:24,agility:18,control:18}},{id:'retriever',axes:{power:18,agility:24,control:18}},{id:'controller',axes:{power:18,agility:18,control:24}},{id:'balanced',axes:{power:20,agility:20,control:20}}];
const matches=[];
for(const b of builds)for(const r of rivals)for(const plan of ['balanced','net_pressure','patient_defense'] as MatchPlan[])for(const partnerId of Object.keys(PARTNERS_CATALOG)){
 const athlete={...state.athlete,axes:b.axes,selectedPartnerId:partnerId,readiness:{energy:80,nutrition:80,morale:80,fatigue:0}};
 const seeds=128;
 let wins=0,points=0,wonPoints=0,causal=0,errors=0,forced=0;
 const actions:Record<string,{attempts:number,success:number,points:number}>={lob:{attempts:0,success:0,points:0},glass_return:{attempts:0,success:0,points:0},smash:{attempts:0,success:0,points:0}};
 const winsBySeed=[];
 for(let i=0;i<seeds;i++){
  const m=simulatePracticeMatch(athlete,'matrix:'+i,r,plan,plan,true,undefined,false,'causal_v1');
  const win=m.winner==='player_pair';wins+=Number(win);winsBySeed.push(Number(win));points+=m.events.length;
  for(const e of m.events){wonPoints+=Number(e.winningPair==='player_pair');errors+=Number(e.shotType==='unforced_error'&&e.winningPair==='opponent_pair');const x=e.causalExchange;if(!x)continue;causal++;if(x.actor!=='player_pair')continue;const a=actions[x.action]!;a.attempts++;a.success+=Number(x.execution.success);a.points+=Number(e.winningPair==='player_pair');forced+=Number(x.finish==='retrieval_failed');}
 }
 matches.push({build:b.id,axes:b.axes,rival:r.id,rivalAxes:r.axes,plan,partnerId,seeds,wins,points,wonPoints,causal,errors,forced,actions,winsBySeed});
}
// Earned checkpoints: same progression opportunity, not equal synthetic stat mass.
// B and C below deliberately test eligibility-only and reduced baseline effects
// using the existing signature effect, not a new runtime foundation system.
import {readFileSync} from 'node:fs';
const careers=JSON.parse(readFileSync('docs/evidence/causal-sport/career-candidate.json','utf8'));
const projections=[];
for(const row of careers.rows.filter((r:any)=>r.arm==='K'&&r.engagement==='ordinary'))for(const c of row.checkpoints.filter((c:any)=>[24,72,144].includes(c.sets))){
 const permanent=c.axes as PrimaryAxes,initial=c.initialAxes as PrimaryAxes,eff=c.effective as PrimaryAxes;
 const gear=Object.fromEntries(axes.map(k=>[k,eff[k]-permanent[k]])) as unknown as PrimaryAxes;
 for(const arch of ['A','B','C'] as const)for(const kit of ['basic','earned'] as const)for(const technique of ['none','eligible'] as const){
  const coeff=arch==='A'?1:arch==='B'?0:.6;
  const a=Object.fromEntries(axes.map(k=>[k,initial[k]+coeff*(permanent[k]-initial[k])+(kit==='earned'?gear[k]:0)])) as unknown as PrimaryAxes;
  const sig=row.build==='control'&&permanent.control>=6?{perkId:'perk_precision_lob',baseAxis:permanent.control}:row.build==='agility'&&permanent.agility>=6?{perkId:'perk_glass_retriever',baseAxis:permanent.agility}:undefined;
  const athlete={...state.athlete,axes:a,readiness:{energy:80,nutrition:80,morale:80,fatigue:0}};
  let wins=0,points=0,wonPoints=0;const seeds=64;
  for(let i=0;i<seeds;i++){const m=simulatePracticeMatch(athlete,'projection:'+row.now+':'+c.sets+':'+i,{name:c.rivalName,axes:c.rivalAxes},'balanced','balanced',true,technique==='eligible'?sig:undefined,false,'causal_v1');wins+=Number(m.winner==='player_pair');points+=m.events.length;wonPoints+=m.events.filter(e=>e.winningPair==='player_pair').length;}
  projections.push({build:row.build,seed:row.seed,sets:c.sets,arch,kit,technique,signature:technique==='eligible'?sig??null:null,permanent,initial,gear,projected:a,trainingMinutes:c.trainingMinutes,cash:c.cash,earned:c.earned,rival:c.rivalName,seeds,wins,points,wonPoints});
 }
}
console.log(JSON.stringify({eventRows,matches,projections},null,2));
