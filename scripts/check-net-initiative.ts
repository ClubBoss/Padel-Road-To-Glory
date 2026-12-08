import {simulatePracticeMatch} from '../src/core/match/practiceMatch';
import {resolveNetRally,type NetStep,type NetRecord} from '../src/core/match/netRally';
import type {CalibrationInput,SportingAblation} from '../src/core/match/calibratedRally';
import type {SportingEngine} from '../src/core/match/causalRally';
import {createSportFirst} from '../src/experimental/v10g/sportFirst';
import {deltaArenaRival} from '../src/experimental/w19/deltaEngine';
import {PARTNERS_CATALOG} from '../src/content/catalogs/gameCatalog';
import type {PrimaryAxes} from '../src/core/types';
import type {MatchPlan,RallyPair} from '../src/core/match/rallyTrace';
import {FRAMES} from '../src/experimental/v10b/catalog';
import {accessory} from '../src/experimental/v10h/athleteKit';
const s=createSportFirst(1796600000800,true,true).athlete;
const rivals=(['glass','overhead','precision'] as const).map(id=>({id,...deltaArenaRival(id)}));
const stages=[{id:'early',value:6},{id:'middle',value:16},{id:'late',value:26},{id:'arena-stress',value:20}];
const arms:{id:string;engine:SportingEngine;research?:SportingAblation}[]=[{id:'IX',engine:'causal_v2'},{id:'P0',engine:'causal_p0'},{id:'P1',engine:'causal_v3'},...(['opening','execution','quality','position','conversion','legacy','return'] as const).map(research=>({id:'IX-'+research,engine:'causal_v2' as const,research}))];
const empty=()=>({initialSituations:0,ownNet:0,otherNet:0,neutral:0,chosen:{},legal:{},attempts:{},qualities:{},gained:0,retained:0,lost:0,opponentDenied:0,attackCreated:0,attackReceived:0,conversionAttempts:0,conversions:0,closingAttempts:0,closingConversions:0,closingDenials:0,defensiveDenials:0,pressureContinues:0,terminalWins:0,successfulGlass:0,glassPointsWon:0});
type Counts=ReturnType<typeof empty>;
const increment=(a:Record<string,number>,k:string)=>{a[k]=(a[k]??0)+1;};
function countStep(x:NetStep,c:Counts,other:Counts,winner:RallyPair,isSetup=false){
 c.initialSituations++;c.ownNet+=Number(x.before.net===x.actor);c.neutral+=Number(x.before.net==='neutral');c.otherNet+=Number(x.before.net!=='neutral'&&x.before.net!==x.actor);
 increment(c.chosen,x.intent);for(const a of x.legal)increment(c.legal,a);increment(c.attempts,x.action);increment(c.qualities,x.action+':'+x.quality);
 if(!x.terminal){
  const update=(pair:RallyPair,target:Counts)=>{target.gained+=Number(x.before.net!==pair&&x.after.net===pair);target.retained+=Number(x.before.net===pair&&x.after.net===pair);target.lost+=Number(x.before.net===pair&&x.after.net!==pair);target.attackCreated+=Number(x.after.ball==='high'&&x.after.net===pair);};
  update(x.actor,c);update(x.actor==='player_pair'?'opponent_pair':'player_pair',other);
 }else{(x.terminal===x.actor?c:other).terminalWins++;}
 c.attackReceived+=Number(x.legal.includes('smash'));
 if(!isSetup&&(x.action==='smash'||x.action==='volley'&&x.before.net===x.actor)){c.conversionAttempts++;c.conversions+=Number(x.terminal===x.actor);other.defensiveDenials+=Number(!x.roll.success);c.pressureContinues+=Number(x.roll.success&&!x.terminal);}
 if(x.action==='glass_return'&&x.roll.success){c.successfulGlass++;c.glassPointsWon+=Number(winner===x.actor);if(x.after.net==='neutral')c.opponentDenied++;}
}
function countNet(x:NetRecord,counts:Record<RallyPair,Counts>,winner:RallyPair){
 for(const step of [x.setup,...x.steps])countStep(step,counts[step.actor],counts[step.actor==='player_pair'?'opponent_pair':'player_pair'],winner,step===x.setup);
 if(x.closing){const a=counts[x.closing.attackPair],b=counts[x.closing.attackPair==='player_pair'?'opponent_pair':'player_pair'];a.closingAttempts++;a.closingConversions+=Number(x.closing.roll.success);b.closingDenials+=Number(!x.closing.roll.success);}
}
const matrix=[];
for(const arm of arms)for(const stage of stages)for(const build of ['attack','defense','control','balanced','hybrid'] as const)for(const r of rivals)for(const plan of ['balanced','net_pressure','patient_defense'] as MatchPlan[])for(const partnerId of Object.keys(PARTNERS_CATALOG)){
 if(process.argv.includes('--net-only')&&arm.id!=='P1')continue;
 if(arm.research&&(stage.id!=='middle'||build==='hybrid'))continue;
 const v=stage.value,d=stage.id==='early'?1.5:3;
 const hero={power:v,agility:v,control:v};
 if(build==='hybrid'){hero.power+=d;hero.agility+=d;hero.control-=2*d;}
 else if(build!=='balanced'){const k=build==='attack'?'power':build==='defense'?'agility':'control';for(const a of ['power','agility','control'] as const)hero[a]+=a===k?2*d:-d;}
 const partner=PARTNERS_CATALOG[partnerId]!;
 const target=.6*v+.4*6;const rMean=(r.axes.power+r.axes.agility+r.axes.control)/3;
 const rivalAxes=stage.id==='arena-stress'?r.axes:Object.fromEntries((['power','agility','control'] as const).map(k=>[k,r.axes[k]/rMean*target])) as unknown as PrimaryAxes;
 const athlete={...s,axes:hero,selectedPartnerId:partnerId,preferredSide:partner.preferredSide==='left'?'right' as const:'left' as const,readiness:{energy:80,nutrition:80,morale:80,fatigue:0}};
 const seeds=32,bySeed=[];let wins=0,points=0,wonPoints=0,causal=0,causalWins=0,unforced=0,opponentUnforced=0,actualGlass=0,primaryGlass=0,eligibleSets=0,objective=0,netChanged=0;
 const counts={player_pair:empty(),opponent_pair:empty()};
 for(let k=0;k<seeds;k++){
  const m=simulatePracticeMatch(athlete,'x-matrix:'+k,{name:r.name,axes:rivalAxes},plan,plan,true,undefined,false,arm.engine,arm.research);
  const win=Number(m.winner==='player_pair');wins+=win;bySeed.push(win);points+=m.events.length;
  let g=0,primary=0;
  for(const e of m.events){
   wonPoints+=Number(e.winningPair==='player_pair');unforced+=Number(e.shotType==='unforced_error'&&e.winningPair==='opponent_pair');opponentUnforced+=Number(e.shotType==='unforced_error'&&e.winningPair==='player_pair');
   const x=e.causalExchange;if(!x?.calibration)continue;causal++;causalWins+=Number(e.winningPair==='player_pair');
   if(x.net){countNet(x.net,counts,e.winningPair);netChanged+=Number([x.net.setup,...x.net.steps].some(y=>y.before.net!==y.after.net));
    if(e.winningPair==='player_pair'&&x.net.steps.some(y=>y.actor==='player_pair'&&y.action==='glass_return'&&y.roll.success))g++;
   }
   if(x.actor==='player_pair'&&x.action==='glass_return'&&x.execution.success&&e.winningPair==='player_pair')primary++;
  }
  actualGlass+=g;primaryGlass+=primary;eligibleSets+=Number(g>=3);objective+=Number(win&&primary>=3);
 }
 matrix.push({arm:arm.id,stage:stage.id,build,hero,rival:r.id,rivalAxes,plan,partnerId,seeds,wins,points,wonPoints,causal,causalWins,unforced,opponentUnforced,counts,netChanged,actualGlass,primaryGlass,eligibleSets,objective,bySeed});
}
const controlled=[];
const base={power:12,agility:12,control:12},zero={power:0,agility:0,control:0},flat=(v:number)=>({power:v,agility:v,control:v});
const f=(patch:Partial<CalibrationInput>={}):CalibrationInput=>({hero:base,equipment:zero,partner:base,rival:base,side:'right',condition:0,fatigue:0,chemistry:45,natural:true,playerPlan:'balanced',rivalPlan:'balanced',effects:{lob:{skill:0,development:0,equipment:0},glass_return:{skill:0,development:0,equipment:0},smash:{skill:0,development:0,equipment:0}},...patch});
const factors=[{id:'base',f:f()},{id:'P+4',f:f({hero:{...base,power:16}})},{id:'A+4',f:f({hero:{...base,agility:16}})},{id:'C+4',f:f({hero:{...base,control:16}})},
 ...[4,10,18,28].map(v=>({id:'competence-'+v,f:f({hero:flat(v),partner:flat(v),rival:flat(v)})})),
 ...(['net_pressure','patient_defense'] as const).map(playerPlan=>({id:playerPlan,f:f({playerPlan})})),
 ...(['net_pressure','patient_defense'] as const).map(rivalPlan=>({id:'rival-'+rivalPlan,f:f({rivalPlan})})),
 {id:'left',f:f({side:'left',hero:{power:18,agility:9,control:9}})},{id:'right',f:f({hero:{power:18,agility:9,control:9}})},{id:'low-chemistry',f:f({chemistry:20,natural:false})},{id:'high-chemistry',f:f({chemistry:85})},{id:'fatigue',f:f({fatigue:1.5})},
 ...(['club-drive','club-touch','overhead','placement','kingfisher'] as const).map(id=>({id,f:f({equipment:FRAMES[id].axes})})),
 ...(['shoe-stable','shoe-swift','grip-rare','grip-attack'] as const).map(id=>({id,f:f({equipment:accessory(id).bonus})})),
 {id:'precision-perk',f:f({effects:{...f().effects,lob:{skill:0,development:0,equipment:0,perk:{id:'perk_precision_lob',advantage:1}}}})},
 {id:'glass-perk',f:f({effects:{...f().effects,glass_return:{skill:0,development:0,equipment:0,perk:{id:'perk_glass_retriever',advantage:1}}}})}];
for(const factor of factors)for(const server of ['player_pair','opponent_pair'] as const)for(const quality of ['deep','short'] as const){
 const counts={player_pair:empty(),opponent_pair:empty()};let wins=0,changed=0,steps=0,glassAny=0,glassPrimary=0,glassWon=0;const paired=[];
 const n=1024;
 for(let k=0;k<n;k++){
  const opening={version:'return_v1' as const,receivingPair:server==='player_pair'?'opponent_pair' as const:'player_pair' as const,quality};
  const i={seed:'x-controlled:'+k,index:0,server,opening,requested:'lob' as const,frozen:factor.f};
  const x=resolveNetRally(i),ref=resolveNetRally({...i,frozen:f()}),r=x.exchange.net!;
  const win=x.winningPair==='player_pair';wins+=Number(win);paired.push(Number(win)-Number(ref.winningPair==='player_pair'));
  countNet(r,counts,x.winningPair);changed+=Number([r.setup,...r.steps].some(y=>y.before.net!==y.after.net));steps+=r.steps.length;
  const any=r.steps.some(y=>y.actor==='player_pair'&&y.action==='glass_return'&&y.roll.success);glassAny+=Number(any);glassWon+=Number(any&&win);glassPrimary+=Number(x.exchange.actor==='player_pair'&&x.exchange.action==='glass_return'&&x.exchange.execution.success&&win);
 }
 const mean=paired.reduce((a,b)=>a+b,0)/n,se=Math.sqrt(paired.reduce((a,x)=>a+(x-mean)**2,0)/(n-1)/n);
 controlled.push({factor:factor.id,server,quality,n,wins,changed,steps,glassAny,glassWon,glassPrimary,counts,pairedDifference:mean,paired95:[mean-1.96*se,mean+1.96*se]});
}
console.log(JSON.stringify({matrix,controlled}));
