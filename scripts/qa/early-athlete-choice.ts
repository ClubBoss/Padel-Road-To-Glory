/** Read-only matched comparison on isolated, previously earned ordinary Career World rows.
 * Usage: tsx scripts/qa/early-athlete-choice.ts <carrier4.json> <carrier10.json> <carrier30.json>
 * Each fork uses the same saved career, same match opponent/seed and actual authority.
 * No saved player career, economic parameter, strength cap or match outcome is altered. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {newGame} from '../economy-pilot/playable';
import {MemoryAuthority,type CareerRow} from '../../src/experimental/liveSettlement/authority';
import {CANDIDATE_SLOT} from '../../src/experimental/liveSettlement/candidateSave';
import {type CandidateAction} from '../../src/experimental/liveSettlement/candidateCareer';
import {preparedLiveSetup} from '../../src/experimental/liveSettlement/deltaAdapter';
import {LiveMatchRecorder} from '../../src/experimental/liveSettlement/record';
import {CONVERGENCE_SCALE} from '../../src/experimental/livePractice/sportingSetup';
import {archiveModel,equipArchiveModel,type ModelId} from '../../src/experimental/bplus/archive';
import {availableSp,permanentRank,type Axis} from '../../src/lib/legacies/progression';
import {deltaFrontier} from '../../src/experimental/w19/deltaEngine';
import {formOf,ordinaryAthlete} from '../../src/experimental/careerWorld/courtNumbers';

const axes=['power','agility','control'] as const;
const load=(file:string):CareerRow=>JSON.parse(readFileSync(file,'utf8'));
const open=async(row:CareerRow)=>{
 const store=new MemoryAuthority();await store.adopt(CANDIDATE_SLOT,row.payload);
 const career=newGame(store,'rpg3',false,false,2,true,true,true,true);
 const initial=await career.open();
 const action=async(op:CandidateAction)=>{const out=await career.write(await career.open(),op);assert.equal(out,'applied',JSON.stringify(op));return (await career.open()).save;};
 return {career,initial:initial.save,action};
};
type Choice = {name:string;drill?:typeof axes[number];point?:Axis;racket?:ModelId};
async function compare(row:CareerRow,choice:Choice){
 const {initial,action,career}=await open(row),start=initial.delta;
 if(choice.point){assert(availableSp(initial.rpg!)>0);await action({type:'allocate',axis:choice.point});}
 if(choice.drill){
  const began=await action({type:'train',axis:choice.drill});assert.equal(began.delta.development?.home?.axis,choice.drill);
  await action({type:'advance',now:began.delta.clockMs+60_000});
 }
 if(choice.racket){await action({type:'develop',change:d=>equipArchiveModel(d,choice.racket!,d.archive!.revision)});}
 const state=(await career.open()).save;
 assert.equal(state.delta.matchSeq,start.matchSeq);assert.equal(state.delta.archive?.ppHalf,start.archive?.ppHalf);
 assert.deepEqual(state.delta.archive?.cases,start.archive?.cases);
 assert.equal(state.delta.athlete.economy.cashCents,start.athlete.economy.cashCents);
 const rival=deltaFrontier(start).ordinaryRivals[0]!.name;
 const prepared=await action({type:'prepare',args:[false,'balanced',undefined,false,rival]});
 const setup=preparedLiveSetup(prepared.delta,prepared.rpg!)!;assert(setup);
 const record=new LiveMatchRecorder(setup,CONVERGENCE_SCALE);
 const first=record.newPoint();
 const engineBuild={...first.builds.alex};
 const context=[];
 // Identical seed/setup sequence and no user inputs. Observe actual contacts only,
 // not a promise of match wins; points may naturally diverge with the chosen build.
 for(let i=0;i<8&&!record.finished;i++){
   const p=i===0?first:record.newPoint();
   while(!p.result&&record.withinBudget(p))p.step(null);
   const hit=p.events.find(e=>e.kind==='stroke'&&e.actor==='alex');
   context.push({hit:hit??null,won:p.result?.winner,ticks:p.tick});
   record.complete(p);
 }
 const form=formOf(ordinaryAthlete(state.delta,state.rpg));
 return {name:choice.name,set:start.matchSeq,opp:rival,seed:setup.seed,base:state.delta.athlete.axes,
   effort:state.delta.development?.effort,rp:axes.map(a=>permanentRank(state.rpg!,a)),kit:state.delta.archive!.equipped,form,engineBuild,
   opponent:setup.athletes.slice(2).map(a=>({id:a.id,effective:a.effective})),context};
}
async function main(){
 const files=process.argv.slice(2);assert(files.length===3);
 for(const f of files){
   const row=load(f),{initial}=await open(row),d=initial.delta;
   const choices:Choice[]=[{name:'unchanged'}];
   if(d.matchSeq<=4&&availableSp(initial.rpg!)>0){choices.push({name:'power point',point:'power'},{name:'control point',point:'control'});}
   else if(d.matchSeq<=10){choices.push({name:'free power drill',drill:'power'},{name:'free agility drill',drill:'agility'});}
   else {
      const owned=d.archive!.owned.filter(id=>archiveModel(id).slot==='racket');
      for(const r of owned.filter(id=>id!==d.archive!.equipped.racket).slice(0,2))choices.push({name:'owned racket '+r,racket:r});
      choices.push({name:'free agility drill',drill:'agility'});
   }
   const runs:Awaited<ReturnType<typeof compare>>[]=[];for(const c of choices)runs.push(await compare(row,c));
   assert(runs.every(r=>r.seed===runs[0]!.seed&&r.opp===runs[0]!.opp),'same match seed/opponent');
   for(const r of runs)assert.deepEqual(r.opponent,runs[0]!.opponent,'opponent effective axes unchanged');
   console.log(JSON.stringify(runs));
 }
}
void main();
