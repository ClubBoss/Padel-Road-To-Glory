import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {createSportFirst} from '../src/experimental/v10g/sportFirst';
import {advanceDelta,canPlayChampion,prepareDeltaMatch,settleDeltaMatch,improveDeltaAxis,chooseDeltaPerk,axisCost,effectiveAxes,deltaRival,type DeltaState} from '../src/experimental/w19/deltaEngine';
import {openEquipmentCase,equipFrame} from '../src/experimental/v10b/rewards';
import {FRAMES} from '../src/experimental/v10b/catalog';
import {startHomeProgram} from '../src/experimental/v10c/development';
import {toggleMinor} from '../src/experimental/v10i/rpg';
import {rpgDefeatObservation} from '../src/experimental/v10i/RpgPanel';
import {serializeDelta,deserializeDelta} from '../src/experimental/w19/deltaStorage';
import type {PracticeMatch} from '../src/core/match/practiceMatch';
import type {TalentAxis} from '../src/core/match/rpgEffects';
import {writeFileSync} from 'node:fs';
const out='docs/evidence/integrated-rpg';
const seed=1796600000800;
let s=createSportFirst(seed,true,true,'causal_v4');
const t=performance.now();
let prepStarts=0,priorUpgrades=0,opened=0;
const career=[];
for(let n=0;n<100;n++){
 if(n%4===0){const b=s;s=startHomeProgram(s,'agility',true);if(s!==b){s=advanceDelta(s,s.clockMs+300000);prepStarts++;}}
 if(n%3===0){const a=(['power','agility','control'] as const)[n%3===0?Math.floor(n/3)%3:0]!;const b=s;s=improveDeltaAxis(s,a);priorUpgrades+=Number(s!==b);}
 const champ=canPlayChampion(s);
 const d=prepareDeltaMatch(s,champ,'balanced');
 assert.ok(d.draft);const before=s;
 s=settleDeltaMatch(d,'balanced');
 assert.equal(s.matchSeq,before.matchSeq+1);
 for(const c of s.equipment!.cases.filter(c=>!c.receipt)){s=openEquipmentCase(s,c.id);opened++;}
 const own=s.equipment!.owned.find(id=>FRAMES[id].rarity==='club');
 if(own&&s.equipment!.equipped==='borrowed')s=equipFrame(s,own);
 career.push({seq:s.matchSeq,frontier:before.cleared,champ,rival:s.last!.match.opponentName,won:s.last!.match.winner==='player_pair',axes:before.athlete.axes,xp:s.xp});
 // Predetermined first champion defeat after the initial title, with evaluated evidence.
 if(before.cleared>=1&&before.cleared<4&&champ&&s.last!.match.winner==='opponent_pair'&&rpgDefeatObservation(s))break;
}
assert.ok(s.last?.champion&&s.cleared>=1&&s.cleared<4&&s.last.match.winner==='opponent_pair');
const observation=rpgDefeatObservation(s)!;const axis=observation.focus as TalentAxis;
const before=s,receipt=JSON.stringify(before.last),rival=deltaRival(before,true,'club');
assert.equal(rival.name,before.last!.match.opponentName);
assert.deepEqual(rival.axes,before.last!.rivalAxes);
assert.ok(FRAMES[s.equipment!.equipped].rarity!=='rare');
const initialCash=s.athlete.economy.cashCents,initialXp=s.xp,initialPP=s.equipment!.points;
const actions=[];
let b=s;s=startHomeProgram(s,axis,true);assert.notEqual(s,b);actions.push({action:'free targeted practice',elapsedMs:300000,cash:0,xp:0});
s=advanceDelta(s,s.clockMs+300000);const trained=s;
if(s.xp>=axisCost(s,axis)&&s.athlete.axes[axis]<30){b=s;const cost=axisCost(s,axis);s=improveDeltaAxis(s,axis);assert.notEqual(s,b);actions.push({action:'permanent attribute',elapsedMs:0,cash:0,xp:cost});}
const developed=s;
// Alternative: same earned state after free practice, invest XP in knowledge instead of a +1 attribute.
let alternative=trained;const altMinor=toggleMinor(alternative,axis);assert.notEqual(altMinor,alternative);alternative=altMinor;
const altSignature=chooseDeltaPerk(alternative,axis);assert.notEqual(altSignature,alternative);alternative=altSignature;
assert.equal(JSON.stringify(alternative.last),receipt);assert.equal(alternative.xp,trained.xp-45);assert.deepEqual(deltaRival(alternative,true,'club'),rival);
if(s.athlete.axes[axis]>=5&&s.xp>=15){b=s;s=toggleMinor(s,axis);assert.notEqual(s,b);actions.push({action:'learn minor',elapsedMs:0,cash:0,xp:15});}
const talent=s;
if(s.athlete.axes[axis]>=(axis==='control'?6:5)&&s.xp>=30){b=s;s=chooseDeltaPerk(s,axis);assert.notEqual(s,b);actions.push({action:'learn signature',elapsedMs:0,cash:0,xp:30});}
const after=s;
assert.equal(s.athlete.economy.cashCents,initialCash);assert.equal(s.equipment!.points,initialPP);
assert.equal(JSON.stringify(s.last),receipt);assert.deepEqual(deltaRival(s,true,'club'),rival);
assert.ok(s.athlete.axes[axis]>before.athlete.axes[axis]);
const score=(m:PracticeMatch)=>{let legal=0,attempt=0,clean=0,excellent=0,gained=0,retained=0,denials=0,converted=0,pointWins=0,minor=0,perk=0;
 for(const e of m.events){
  pointWins+=Number(e.winningPair==='player_pair');
  for(const z of e.causalExchange?.net?.steps??[]){
   if(!z.terminal){gained+=Number(z.before.net!=='player_pair'&&z.after.net==='player_pair');retained+=Number(z.before.net==='player_pair'&&z.after.net==='player_pair');}
   if(z.actor!=='player_pair'){denials+=Number(z.action==='smash'&&!z.roll.success);continue;}
   const relevant=(a:string)=>axis==='agility'?a==='glass_return':axis==='power'?a==='smash'||a==='volley':a==='lob'||a==='bandeja';
   legal+=Number(z.legal.some(relevant));
   if(relevant(z.action)){attempt++;clean+=Number(z.roll.success);excellent+=Number(z.quality==='excellent');}
   converted+=Number(z.terminal==='player_pair'&&(z.action==='smash'||z.action==='volley'));minor+=Number(!!z.minor);perk+=Number(!!z.perk);
  }
 }
 return {win:Number(m.winner==='player_pair'),points:m.events.length,pointWins,legal,attempt,clean,excellent,gained,retained,denials,converted,minor,perk};
};
const rows=[];
for(const [id,state] of [['before',before],['free-practice',trained],['permanent',developed],['minor',talent],['prepared',after],['alternative-minor',altMinor],['alternative-signature-plus-minor',alternative]] as const){
 const totals:Record<string,number>={};
 for(let k=0;k<128;k++){
  // Diagnostic projections only: same seed, actual unchanged encounter, same
  // partner and tactic. No altered state is settled or persisted.
  const input:DeltaState={...state,athlete:{...state.athlete,createdAtMs:1796600170000+k}};
  const m=prepareDeltaMatch(input,true,'balanced').draft!.choices.balanced;
  assert.equal(m.opponentName,rival.name);
  for(const [key,n] of Object.entries(score(m)))totals[key]=(totals[key]??0)+n;
 }
 rows.push({id,axes:state.athlete.axes,effective:effectiveAxes(state),xp:state.xp,talent:state.rpg,equipped:state.equipped,totals});
}
const draft=prepareDeltaMatch(after,true,'balanced');assert.ok(draft.draft);
assert.deepEqual(draft.draft.rivalAxes,rival.axes);
assert.ok(deserializeDelta(serializeDelta(draft)));
const rematch=settleDeltaMatch(draft,'balanced');assert.equal(rematch.matchSeq,after.matchSeq+1);assert.equal(settleDeltaMatch(rematch,'balanced'),rematch);assert.ok(deserializeDelta(serializeDelta(rematch)));
const data={seed,career,prior:{prepStarts,priorUpgrades,opened},barrier:{name:rival.name,axes:rival.axes,frontier:before.cleared,matchSeq:before.matchSeq,score:before.last!.match.finalScore,observation,gear:before.equipment!.equipped,partner:before.last!.match.partnerName,base:before.athlete.axes,effective:effectiveAxes(before),xp:initialXp},actions,cost:{cash:initialCash-s.athlete.economy.cashCents,pp:initialPP-s.equipment!.points,xp:initialXp-s.xp,elapsedMs:after.clockMs-before.clockMs,decisions:actions.length,scriptWallMs:Math.round(performance.now()-t)},rows,alternative:{cash:0,pp:0,xp:45,elapsedMs:300000,decisions:3,gear:alternative.equipment!.equipped,active:alternative.rpg!.active,signature:alternative.equipped},actualRematch:{score:rematch.last!.match.finalScore,winner:rematch.last!.match.winner,seq:rematch.matchSeq,receiptUnchangedDuringPrep:true}};
writeFileSync(out+'/rematch.json',JSON.stringify(data,null,2));
writeFileSync('/tmp/mcxi-barrier-save.json',serializeDelta(before));
writeFileSync('/tmp/mcxi-prepared-save.json',serializeDelta(alternative));
console.log(JSON.stringify({...data,career:undefined}));
