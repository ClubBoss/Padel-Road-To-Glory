import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {deserializeDelta,serializeDelta} from '../src/experimental/w19/deltaStorage';
import {prepareDeltaMatch,lockDeltaTactic,improveDeltaAxis,chooseDeltaPerk,axisCost,housingCost,advanceDelta,type DeltaState} from '../src/experimental/w19/deltaEngine';
import {worldRivalProfile} from '../src/experimental/v10d/rivals';
import {toggleMinor} from '../src/experimental/v10i/rpg';
import {buyBasicFrame,pointPurchaseEligibility,availablePool} from '../src/experimental/v10b/rewards';
import {BASIC_CASH_CENTS,frameIds} from '../src/experimental/v10b/catalog';
import {HOME_EQUIPMENT_COST} from '../src/experimental/v10c/development';
import {recordedLobDepth} from '../src/ui/components/RallyCourt';
const dir='docs/evidence/refinement',read=(n:string)=>deserializeDelta(readFileSync('docs/evidence/consolidation/checkpoints/'+n+'.json','utf8'))!;
const plans=['balanced','net_pressure','patient_defense'] as const,axes=['power','agility','control'] as const;
type Plan=typeof plans[number];
const cells=128;
function measure(s:DeltaState,champ:boolean,name:string,plan:Plan,base:number){
 const out={sets:0,wins:0,points:0,pointWins:0,games:0,gameWins:0,actions:{} as Record<string,{n:number;success:number}>,netGainEligible:0,netGains:0,netRetentionEligible:0,netRetained:0,attackOpportunities:0,attackConversions:0,minorActivations:0,signatureActivations:0};
 const outcomes:number[]=[];
 for(let k=0;k<cells;k++){
  const seed={...s,athlete:{...s.athlete,createdAtMs:base+k}};
  const d=prepareDeltaMatch(seed,champ,plan,undefined,false,champ?undefined:name).draft!;
  assert.equal(d.rivalName,name);
  const m=d.choices[plan];out.sets++;out.wins+=Number(m.winner==='player_pair');outcomes.push(Number(m.winner==='player_pair'));
  out.games+=m.finalScore.gamesPlayer+m.finalScore.gamesOpponent;out.gameWins+=m.finalScore.gamesPlayer;
  for(const e of m.events){out.points++;out.pointWins+=Number(e.winningPair==='player_pair');for(const z of [e.causalExchange?.net?.setup,...e.causalExchange?.net?.steps??[]]){
   if(z?.actor!=='player_pair')continue;
   const action=out.actions[z.action]??={n:0,success:0};action.n++;action.success+=Number(z.roll.success);
   if(!z.terminal){if(z.before.net!=='player_pair'){out.netGainEligible++;out.netGains+=Number(z.after.net==='player_pair');}else{out.netRetentionEligible++;out.netRetained+=Number(z.after.net==='player_pair');}}
   if(z.before.ball==='high'&&z.legal.includes('smash')){out.attackOpportunities++;out.attackConversions+=Number(z.terminal==='player_pair');}
   out.minorActivations+=Number(!!z.minor);out.signatureActivations+=Number(!!z.perk);
  }}
 }
 return {...out,outcomes};
}
const tact=[];
for(const name of ['near','intermediate','gap']){
 const s=read(name),last=s.last!,champ=last.champion,rival=last.match.opponentName;
 const rows=plans.map(plan=>({plan,...measure(s,champ,rival,plan,1796700900000)}));
 tact.push({name,axes:s.athlete.axes,rival,rivalAxes:last.rivalAxes,recommended:worldRivalProfile(rival,last.rivalAxes).recommendedPlan,rows});
}
const s=read('intermediate'),budget=s.xp,rival=s.last!.match.opponentName;
assert.ok(s.cleared>0&&budget>=45&&!s.equipped&&s.rpg!.active.length===0);
let permanent=s;for(let k=0;k<10;k++){const a=[...axes].filter(a=>axisCost(permanent,a)<=permanent.xp&&permanent.athlete.axes[a]<30).sort((a,b)=>permanent.athlete.axes[a]-permanent.athlete.axes[b])[0];if(!a)break;permanent=improveDeltaAxis(permanent,a);}
const configs=[['unspent',s],['permanent',permanent],['signature',chooseDeltaPerk(s,'agility')],['minor',toggleMinor(s,'agility')],['three-minors',axes.reduce((x,a)=>toggleMinor(x,a),s)],['signature-plus-minor',chooseDeltaPerk(toggleMinor(s,'agility'),'agility')]] as const;
const talents=configs.map(([id,x])=>({id,budget,spent:budget-x.xp,remaining:x.xp,axes:x.athlete.axes,minor:x.rpg!.active,signature:x.equipped,...measure(x,true,rival,'balanced',1796701000000)}));
const spending=['fresh','intermediate','advanced'].map(n=>{const x=read(n);return {name:n,cash:x.athlete.economy.cashCents,bank:x.bankCents,xp:x.xp,pp:x.equipment!.points,housingCost:housingCost(x),trainingGearCost:HOME_EQUIPMENT_COST,trainingGearOwned:x.development?.equipment,basicFrameCost:BASIC_CASH_CENTS,basicFrameAvailable:buyBasicFrame(x)!==x,randomCase:pointPurchaseEligibility(x,x.equipment!.revision,{pool:availablePool(x)}),targets:frameIds(true).filter(id=>!x.equipment!.owned.includes(id)).map(item=>({item,...pointPurchaseEligibility(x,x.equipment!.revision,{item})}))};});
const fresh=read('fresh');
const trained=improveDeltaAxis(advanceDelta((await import('../src/experimental/v10c/development')).startHomeProgram(fresh,'power',true),fresh.clockMs+300000),'power');
let deep:unknown,short:unknown;
// First eligible event, not a search for a favorable match result.
for(const state of [trained,read('near'),read('intermediate'),read('gap')])for(const plan of plans){
 const champ=state.last?.champion??false;const d=lockDeltaTactic(prepareDeltaMatch(state,champ,plan),plan);const m=d.draft!.choices[plan];
 let a:unknown,b:unknown;
 for(const [point,e] of m.events.entries()){
  const net=e.causalExchange?.net;if(!net||!e.rally)continue;
  for(const z of [net.setup,...net.steps]){
   if(z.strokeIndex===null||z.actor!=='player_pair')continue;
   const next=[net.setup,...net.steps].find(q=>q.strokeIndex===z.strokeIndex!+1);
   const kind=recordedLobDepth(e.rally.strokes[z.strokeIndex],z);
   if(kind==='deep'&&!a&&z.before.net!=='player_pair'&&z.after.net==='player_pair'&&next)a={point,strokeIndex:z.strokeIndex,matchSeed:m.seed,event:e,next};
   if(kind==='short'&&!b&&next?.actor==='opponent_pair'&&['smash','bandeja'].includes(next.action))b={point,strokeIndex:z.strokeIndex,matchSeed:m.seed,event:e,next};
  }
 }
 if(a&&!deep){deep=a;writeFileSync(dir+'/deep-save.json',serializeDelta(d));}
 if(b&&!short){short=b;writeFileSync(dir+'/short-save.json',serializeDelta(d));}
}
assert.ok(deep&&short);writeFileSync(dir+'/replays.json',JSON.stringify({deep,short},null,2));
writeFileSync(dir+'/diagnostic.json',JSON.stringify({cells,tactics:tact,talents,spending},null,2));
console.log(JSON.stringify({tactics:tact.map(x=>({name:x.name,rival:x.rival,recommended:x.recommended,rows:x.rows.map(y=>({plan:y.plan,wins:y.wins,points:y.pointWins/y.points,actions:y.actions,netGains:[y.netGains,y.netGainEligible],attack:[y.attackConversions,y.attackOpportunities]}))})),talents:talents.map(y=>({id:y.id,spent:y.spent,remaining:y.remaining,wins:y.wins,points:y.pointWins/y.points,minor:y.minorActivations,signature:y.signatureActivations})),spending,replays:true}));
