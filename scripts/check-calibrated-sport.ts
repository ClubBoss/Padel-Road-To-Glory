import {resolveCalibratedRally, type CalibrationInput} from '../src/core/match/calibratedRally';
import {resolveCausalRally,type CausalAction} from '../src/core/match/causalRally';
import {simulatePracticeMatch} from '../src/core/match/practiceMatch';
import {createSportFirst} from '../src/experimental/v10g/sportFirst';
import {deltaArenaRival} from '../src/experimental/w19/deltaEngine';
import {FRAMES} from '../src/experimental/v10b/catalog';
import {accessory} from '../src/experimental/v10h/athleteKit';
import {PARTNERS_CATALOG} from '../src/content/catalogs/gameCatalog';
import type {PrimaryAxes} from '../src/core/types';
import type {MatchPlan,RallyPair} from '../src/core/match/rallyTrace';
const zero={power:0,agility:0,control:0},base={power:12,agility:12,control:12};
const flat=(v:number)=>({power:v,agility:v,control:v});
const effects=():CalibrationInput['effects']=>({lob:{skill:0,development:0,equipment:0},glass_return:{skill:0,development:0,equipment:0},smash:{skill:0,development:0,equipment:0}});
const frozen=(patch:Partial<CalibrationInput>={}):CalibrationInput=>({hero:base,equipment:zero,partner:base,rival:base,side:'right',condition:0,fatigue:0,chemistry:45,natural:true,playerPlan:'balanced',rivalPlan:'balanced',effects:effects(),...patch});
const n=2048;
const factors:{id:string;f:CalibrationInput;legacy?:boolean}[]=[
 {id:'VIII',f:frozen(),legacy:true},{id:'IX',f:frozen()},
 {id:'P+4',f:frozen({hero:{...base,power:16}})},{id:'A+4',f:frozen({hero:{...base,agility:16}})},{id:'C+4',f:frozen({hero:{...base,control:16}})},
 {id:'novice',f:frozen({hero:flat(4),partner:flat(4),rival:flat(4)})},{id:'developing',f:frozen({hero:flat(10),partner:flat(10),rival:flat(10)})},{id:'experienced',f:frozen({hero:flat(18),partner:flat(18),rival:flat(18)})},{id:'elite',f:frozen({hero:flat(28),partner:flat(28),rival:flat(28)})},
 {id:'left',f:frozen({side:'left',hero:{power:18,agility:9,control:9}})},{id:'right',f:frozen({side:'right',hero:{power:18,agility:9,control:9}})},
 {id:'low-chemistry',f:frozen({chemistry:20,natural:false})},{id:'high-chemistry',f:frozen({chemistry:85})},{id:'fatigue',f:frozen({fatigue:1.5})},
 ...(['club-drive','club-touch','overhead','placement','kingfisher'] as const).map(id=>({id,f:frozen({equipment:FRAMES[id].axes})})),
 ...(['shoe-stable','shoe-swift','grip-rare','grip-attack'] as const).map(id=>({id,f:frozen({equipment:accessory(id).bonus})})),
 {id:'precision-perk',f:frozen({effects:{...effects(),lob:{...effects().lob,perk:{id:'perk_precision_lob',advantage:1}}}})},
 {id:'glass-perk',f:frozen({effects:{...effects(),glass_return:{...effects().glass_return,perk:{id:'perk_glass_retriever',advantage:1}}}})}
];
const rows=[];
const count=()=>({situations:0,opportunities:0,attempts:0,success:0,excellent:0,ordinary:0,scramble:0,failed:0,continuation:0,initiative:0,attackCreated:0,converted:0,forcedErrors:0,pointWins:0,pointWinsAfterSuccess:0,closingSum:0,closingN:0});
for(const factor of factors)for(const requested of ['lob','glass_return','smash'] as const){
 const row=count(),paired:number[]=[],qualityWins={ordinary:[0,0],excellent:[0,0],scramble:[0,0],failed:[0,0]};
 for(let k=0;k<n;k++){
  const seed='ix-controlled:'+k,index=0,server='opponent_pair' as const,opening={version:'return_v1' as const,receivingPair:'player_pair' as const,quality:requested==='smash'?'deep' as const:'short' as const};
  const x=factor.legacy?resolveCausalRally({seed,index,server,opening,requested,player:base,rival:base,condition:0,fatigue:0,chemistry:45,natural:true}):resolveCalibratedRally({seed,index,server,opening,requested,frozen:factor.f});
  const ref=resolveCalibratedRally({seed,index,server,opening,requested,frozen:frozen()});
  const a=x.exchange,win=x.winningPair==='player_pair';
  row.situations++;row.pointWins+=Number(win);paired.push(Number(win)-Number(ref.winningPair==='player_pair'));
  row.opportunities+=Number(requested==='smash'?Boolean(a.openingLob&&!a.openingLob.success):true);
  if(a.action!==requested)continue;
  row.attempts++;row.success+=Number(a.execution.success);row.pointWinsAfterSuccess+=Number(a.execution.success&&win);
  row.continuation+=Number(a.closing!==undefined);row.forcedErrors+=Number(a.finish==='retrieval_failed');
  row.converted+=Number(a.finish==='smash_converted');
  row.attackCreated+=Number(a.position==='retreat'||a.calibration?.initiative==='player_pair'&&a.action==='glass_return');
  if(a.calibration){const q=a.calibration.quality;row[q]++;qualityWins[q][0]++;qualityWins[q][1]+=Number(win);row.initiative+=Number(a.calibration.initiative==='player_pair');}
  if(a.closing){row.closingSum+=a.closing.probability;row.closingN++;}
 }
 const mean=paired.reduce((a,b)=>a+b,0)/n,se=Math.sqrt(paired.reduce((s,x)=>s+(x-mean)**2,0)/(n-1)/n);
 rows.push({factor:factor.id,requested,...row,qualityWins,pairedDifference:mean,paired95:[mean-1.96*se,mean+1.96*se]});
}
// Comparable-strength matrix: fixed hypothetical scaled existing style profiles,
// equal hero total within stage. Arena stress retains actual rival axes.
const s=createSportFirst(1796600000800,true,true,'causal_v2').athlete;
const rivals=(['glass','overhead','precision'] as const).map(id=>({id,...deltaArenaRival(id)}));
const stages=[{id:'early',value:6},{id:'middle',value:16},{id:'late',value:26},{id:'arena-stress',value:20}];
const matrix=[];
for(const stage of stages)for(const build of ['attack','defense','control','balanced'] as const)for(const r of rivals)for(const plan of ['balanced','net_pressure','patient_defense'] as MatchPlan[])for(const partnerId of Object.keys(PARTNERS_CATALOG)){
 const v=stage.value,d=stage.id==='early'?1.5:3;
 const hero={power:v,agility:v,control:v};
 if(build!=='balanced'){const k=build==='attack'?'power':build==='defense'?'agility':'control';for(const a of ['power','agility','control'] as const)hero[a]+=a===k?2*d:-d;}
 // Mid/late career actual partner base axes retained. Reference opponent mean
 // scales to context-dependent pair competency, not a production rival change.
 const partner=PARTNERS_CATALOG[partnerId]!;
 const target=.6*v+.4*6;const rMean=(r.axes.power+r.axes.agility+r.axes.control)/3;
 const rivalAxes=stage.id==='arena-stress'?r.axes:Object.fromEntries((['power','agility','control'] as const).map(k=>[k,r.axes[k]/rMean*target])) as unknown as PrimaryAxes;
 const athlete={...s,axes:hero,selectedPartnerId:partnerId,preferredSide:partner.preferredSide==='left'?'right' as const:'left' as const,readiness:{energy:80,nutrition:80,morale:80,fatigue:0}};
 const seeds=64,bySeed=[];let wins=0,points=0,wonPoints=0,causal=0,unforced=0,opponentUnforced=0;
 const actions:Record<RallyPair,Record<CausalAction,ReturnType<typeof count>>>={player_pair:{lob:count(),glass_return:count(),smash:count()},opponent_pair:{lob:count(),glass_return:count(),smash:count()}};
 for(let k=0;k<seeds;k++){
  const m=simulatePracticeMatch(athlete,'ix-matrix:'+k,{name:r.name,axes:rivalAxes},plan,plan,true,undefined,false,'causal_v2');
  const win=Number(m.winner==='player_pair');wins+=win;bySeed.push(win);points+=m.events.length;
  for(const e of m.events){
   wonPoints+=Number(e.winningPair==='player_pair');unforced+=Number(e.shotType==='unforced_error'&&e.winningPair==='opponent_pair');opponentUnforced+=Number(e.shotType==='unforced_error'&&e.winningPair==='player_pair');
   const x=e.causalExchange;if(!x?.calibration)continue;causal++;
   const own=actions[x.actor],intent=own[x.calibration.selectedIntent],a=own[x.action],q=x.calibration.quality;
   intent.situations++;intent.opportunities+=Number(x.calibration.selectedIntent==='smash'?x.calibration.opportunity:x.action===x.calibration.selectedIntent);
   a.attempts++;a.success+=Number(x.execution.success);a[q]++;a.continuation+=Number(!!x.closing);a.initiative+=Number(x.calibration.initiative===x.actor);a.attackCreated+=Number(x.position==='retreat'||x.action==='glass_return'&&x.calibration.initiative===x.actor);a.converted+=Number(x.finish==='smash_converted');a.forcedErrors+=Number(x.finish==='retrieval_failed');a.pointWins+=Number(e.winningPair===x.actor);a.pointWinsAfterSuccess+=Number(x.execution.success&&e.winningPair===x.actor);
   if(x.closing){a.closingSum+=x.closing.probability;a.closingN++;}
  }
 }
 matrix.push({stage:stage.id,build,hero,rival:r.id,rivalAxes,plan,partnerId,seeds,wins,points,wonPoints,causal,unforced,opponentUnforced,actions,bySeed});
}
console.log(JSON.stringify({rows,matrix}));
