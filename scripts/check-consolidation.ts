import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {createSportFirst} from '../src/experimental/v10g/sportFirst';
import {advanceDelta,canPlayChampion,prepareDeltaMatch,settleDeltaMatch,improveDeltaAxis,effectiveAxes,deltaRival,type DeltaState} from '../src/experimental/w19/deltaEngine';
import {startHomeProgram} from '../src/experimental/v10c/development';
import {openEquipmentCase,equipFrame} from '../src/experimental/v10b/rewards';
import {FRAMES} from '../src/experimental/v10b/catalog';
import {toggleMinor} from '../src/experimental/v10i/rpg';
import {rpgDefeatObservation} from '../src/experimental/v10i/RpgPanel';
import {recordedLobDepth,rallyFlight} from '../src/ui/components/RallyCourt';
import type {PracticeMatch} from '../src/core/match/practiceMatch';
import {serializeDelta,deserializeDelta} from '../src/experimental/w19/deltaStorage';
const seed=1796700000800, out='docs/evidence/consolidation';
const axes=['power','agility','control'] as const;
const avg=(x:{power:number;agility:number;control:number})=>axes.reduce((a,k)=>a+x[k],0)/3;
const train=(s:DeltaState,a:typeof axes[number])=>advanceDelta(startHomeProgram(s,a,true),s.clockMs+300000);
let s=createSportFirst(seed,true,true,'causal_v4');
const snapshots=[s],career=[];
let near:DeltaState|undefined,gap:DeltaState|undefined;
let anchor:DeltaState|undefined;
const replays:Record<string,unknown>={};
for(let i=0;i<96;i++){
 const a=[...axes].sort((a,b)=>s.athlete.axes[a]-s.athlete.axes[b])[0]!;
 s=train(s,a);s=improveDeltaAxis(s,a);
 const champ=canPlayChampion(s);
 if(champ&&s.cleared===1&&!anchor)anchor=s;
 const d=prepareDeltaMatch(s,champ,'balanced');assert.ok(d.draft);
 const m=d.draft.choices.balanced;
 for(const [point,e] of m.events.entries()){
  const net=e.causalExchange?.net;
  if(!net||!e.rally)continue;
  const records=[net.setup,...net.steps];
  for(const z of records){
   if(z.actor!=='player_pair'||z.strokeIndex===null)continue;
   const stroke=e.rally.strokes[z.strokeIndex],next=e.rally.strokes[z.strokeIndex+1];
   const kind=recordedLobDepth(stroke,z);
   const subsequent=records.find(x=>x.strokeIndex===z.strokeIndex!+1);
   if(!kind||replays[kind]||!stroke||!next||!subsequent)continue;
   if(kind==='deep'&&!(z.after.net==='player_pair'||subsequent.action==='glass_return'))continue;
   if(kind==='short'&&!(subsequent.actor==='opponent_pair'&&['smash','bandeja'].includes(subsequent.action)&&subsequent.legal.includes(subsequent.action)))continue;
   replays[kind]={seq:d.draft.seq,matchSeed:m.seed,point,playerName:m.playerName,partnerName:m.partnerName,playerSide:m.playerSide,opponentName:m.opponentName,strokeIndex:z.strokeIndex,event:e,geometry:rallyFlight(stroke,next,kind),subsequent};
  }
 }
 const rival=d.draft.rivalAxes;
 const input=m.events.find(e=>e.causalExchange?.calibration)?.causalExchange?.calibration?.input;
 const proxy=input?.partner? .65*avg(d.draft.athleteAxes)+.35*avg(input.partner)-avg(rival):null;
 const prior=s;s=settleDeltaMatch(d,'balanced');assert.equal(s.matchSeq,prior.matchSeq+1);
 for(const c of s.equipment!.cases.filter(c=>!c.receipt))s=openEquipmentCase(s,c.id);
 const own=s.equipment!.owned.find(id=>FRAMES[id].rarity==='club');if(own&&s.equipment!.equipped==='borrowed')s=equipFrame(s,own);
 career.push({seq:s.matchSeq,champ,rival:m.opponentName,axes:prior.athlete.axes,proxy,score:m.finalScore,winner:m.winner});
 if(m.winner==='opponent_pair'&&rpgDefeatObservation(s)&&proxy!==null){
  const score=m.finalScore;
  if(!near&&Math.abs(proxy)<=2&&score.gamesOpponent-score.gamesPlayer<=2)near=s;
  if(!gap&&champ&&proxy<=-2.5&&s.cleared>=1&&s.cleared<4)gap=s;
 }
 if([12,18,24,48,96].includes(i+1))snapshots.push(s);
}
function measure(state:DeltaState,champ:boolean,name:string,seedBase:number){
 const rival=deltaRival(state,champ,'club',undefined,false,champ?undefined:name);
 assert.equal(rival.name,name);
 const total={sets:0,wins:0,points:0,pointWins:0,games:0,gameWins:0,netGains:0,netRetained:0,overheads:0,overheadSuccess:0};
 const setOutcomes:number[]=[];
 for(let k=0;k<128;k++){
  const input={...state,athlete:{...state.athlete,createdAtMs:seedBase+k}};
  const d=prepareDeltaMatch(input,champ,'balanced',undefined,false,champ?undefined:name).draft;assert.ok(d);assert.deepEqual(d.rivalAxes,rival.axes);
  const m:PracticeMatch=d.choices.balanced;
  const won=Number(m.winner==='player_pair');total.sets++;total.wins+=won;setOutcomes.push(won);
  total.games+=m.finalScore.gamesPlayer+m.finalScore.gamesOpponent;total.gameWins+=m.finalScore.gamesPlayer;
  for(const e of m.events){total.points++;total.pointWins+=Number(e.winningPair==='player_pair');for(const z of e.causalExchange?.net?.steps??[]){
   if(!z.terminal){total.netGains+=Number(z.before.net!=='player_pair'&&z.after.net==='player_pair');total.netRetained+=Number(z.before.net==='player_pair'&&z.after.net==='player_pair');}
   if(z.actor==='player_pair'&&z.action==='smash'){total.overheads++;total.overheadSuccess+=Number(z.roll.success);}
  }}
 }
 return {axes:state.athlete.axes,effective:effectiveAxes(state),rival,total,setOutcomes};
}
const comparison=(a:number[],b:number[])=>{const ds=b.map((v,i)=>v-a[i]!),mean=ds.reduce((a,b)=>a+b,0)/ds.length;const se=Math.sqrt(ds.reduce((a,b)=>a+(b-mean)**2,0)/(ds.length-1)/ds.length);return {delta:mean,normal95:[mean-1.96*se,mean+1.96*se]};};
const curve=anchor?snapshots.map(x=>({earnedAt:x.matchSeq,...measure({...anchor!,athlete:{...anchor!.athlete,axes:x.athlete.axes}},true,deltaRival(anchor!,true,'club').name,1796700100000)})):[];
function rematch(before:DeltaState|undefined,kind:string){
 if(!before)return null;
 const last=before.last!,name=last.match.opponentName,champ=last.champion,a=rpgDefeatObservation(before)!.focus;
 const rows=[measure(before,champ,name,1796700200000)];
 let current=before;
 const steps=kind==='near'?1:5;
 for(let i=0;i<steps;i++){current=train(current,a);current=improveDeltaAxis(current,a);assert.deepEqual(current.last,before.last);rows.push(measure(current,champ,name,1796700200000));}
 const draft=prepareDeltaMatch(current,champ,'balanced',undefined,false,champ?undefined:name);assert.ok(draft.draft);assert.deepEqual(draft.draft.rivalAxes,last.rivalAxes);
 const after=settleDeltaMatch(draft,'balanced');assert.equal(after.matchSeq,before.matchSeq+1);assert.ok(deserializeDelta(serializeDelta(after)));
 return {seq:before.matchSeq,name,champ,loss:last.match.finalScore,focus:a,prepMs:current.clockMs-before.clockMs,xpSpent:before.xp-current.xp,rows,paired:comparison(rows[0]!.setOutcomes,rows.at(-1)!.setOutcomes),actualRematch:{winner:after.last!.match.winner,score:after.last!.match.finalScore}};
}
const factorBase=anchor?{...anchor,athlete:{...anchor.athlete,axes:snapshots[1]!.athlete.axes}}:undefined;
const factorRows=[];
if(factorBase){
 const name=deltaRival(factorBase,true,'club').name;
 const borrowed=equipFrame(factorBase,'borrowed'),gear=factorBase;
 const talented=toggleMinor(gear,'agility');
 const attributes={...gear,athlete:{...gear.athlete,axes:snapshots[2]!.athlete.axes}};
 const combined=toggleMinor(attributes,'agility');
 for(const [id,x] of [['borrowed',borrowed],['earned-frame',gear],['attributes',attributes],['minor-talent',talented],['attributes-plus-minor',combined]] as const){
  const row=measure(x,true,name,1796700300000);
  factorRows.push({id,frame:x.equipment?.equipped,signature:x.equipped,minor:x.rpg?.active,xp:x.xp,...row});
 }
}
const report={seed,factorRows,policy:'96 balanced matches; free 5min lowest-axis training and affordable XP improvement before each; first eligible title; earned cases; first club frame only',career,curve,near:rematch(near,'near'),gap:rematch(gap,'gap'),replays};
writeFileSync(out+'/diagnostic.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({curve:curve.map(({earnedAt,axes,total})=>({earnedAt,axes,total})),near:report.near&&{seq:report.near.seq,name:report.near.name,rows:report.near.rows.map(x=>x.total),paired:report.near.paired,actual:report.near.actualRematch},gap:report.gap&&{seq:report.gap.seq,name:report.gap.name,rows:report.gap.rows.map(x=>x.total),paired:report.gap.paired,actual:report.gap.actualRematch},replays:Object.keys(replays)}));
