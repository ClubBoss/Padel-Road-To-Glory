import { PracticePoint,RACKET_CAPABILITY_V1,RACKET_DOUBLES_V1,reachOf,replayPoint,type Builds,type PracticeEvent } from '../src/experimental/livePractice/simulation';
import { stageSetup,STAGE_IDS } from '../src/experimental/livePractice/careerSetup';
import { physicalBuildsV1,physicalAxisV1 } from '../src/experimental/livePractice/physicalV1';
const versions={D:RACKET_CAPABILITY_V1,E:RACKET_DOUBLES_V1} as const;
type Stage=typeof STAGE_IDS[number];type Hit=Extract<PracticeEvent,{kind:'stroke'}>;
const avg=(a:number[])=>a.length?+(a.reduce((x,y)=>x+y,0)/a.length).toFixed(5):null;
const parity=(p:PracticePoint)=>{const q=replayPoint(JSON.parse(JSON.stringify(p.replayData())));return JSON.stringify(q.replayData())===JSON.stringify(p.replayData())&&JSON.stringify(q.athletes)===JSON.stringify(p.athletes)&&JSON.stringify(q.ball)===JSON.stringify(p.ball);};
const build=(stage:Stage,axis?:'power'|'agility'|'control',earned?:number):Builds=>{
 const s=stageSetup(stage).setup,b=physicalBuildsV1(s);
 return axis&&earned!==undefined?{...b,alex:{...b.alex!,[axis]:physicalAxisV1(earned)}}:b;
};
const glass=[];
for(const v of ['D','E'] as const)for(const stage of STAGE_IDS)for(const delta of [0,1,5]){
 const earned=stageSetup(stage).setup.athletes[0].effective.agility+delta,b=build('early','agility',earned);
 for(const delay of Array.from({length:17},(_,i)=>i+5))for(const intensity of [.25,.5,.75,1]){
  let alex=0,partner=0,miss=0,replays=0;const margins:number[]=[],ticks:number[]=[],recovery:number[]=[];
  for(let i=0;i<8;i++){
   const p=new PracticePoint('glass',16+i*7919,undefined,b,'near',undefined,versions[v]);
   while(!p.result&&p.tick<240&&!p.events.some(e=>e.kind==='stroke')){
    const t=p.tick+1;p.step(t>=73&&t<73+delay?{x:intensity,z:0}:null);
   }
   const e=p.events.find((e):e is Hit=>e.kind==='stroke');
   if(e?.actor==='alex'){alex++;margins.push(reachOf(p.athletes[0]!)-e.reach);ticks.push(e.tick);recovery.push(e.recoveryTicks??0);}
   else if(e?.actor==='mateo')partner++;else miss++;
   replays+=Number(parity(p));
  }
  glass.push({v,stage,delta,earned,delay,intensity,n:8,alex,partner,miss,margin:avg(margins),tick:avg(ticks),recovery:avg(recovery),replays});
 }
 const p=new PracticePoint('glass',16,undefined,b,'near',undefined,versions[v]);
 while(p.tick<72)p.step(null);
 const start=p.athletes[0]!.x;for(let i=0;i<30;i++)p.step({x:1,z:0},null,{held:true});
 glass.push({v,stage,delta,earned,displacement:p.athletes[0]!.x-start});
}
const auto=[];
for(const stage of STAGE_IDS)for(const [v,version] of Object.entries({D:versions.D,E:versions.E}))for(const scene of ['reach','glass','high','short','prep_attack','prep_volley'] as const)for(const receiver of ['near','far'] as const){
 const m={wins:0,points:0,nearHits:0,farHits:0,nearMiss:0,farMiss:0,nearPrep:0,farPrep:0,nearStretch:0,farStretch:0,nearRecovery:0,farRecovery:0,nearReadyMoving:0,farReadyMoving:0,nearReadyTicks:0,farReadyTicks:0,nearErrors:0,farErrors:0,nearCappedOver:0,farCappedOver:0,replays:0};const outcomes=[];let switches=0,coverageEvents=0,totalTicks=0,firstReturns=0,firstGlass=0;
 for(let i=0;i<12;i++){
  const p=new PracticePoint(scene,16+i*7919,undefined,build(stage),receiver,undefined,version);
  while(!p.result&&p.tick<900){
   const before=p.athletes.map(a=>({stroke:a.stroke,prep:a.preparation??0}));p.step(null);
   for(let j=0;j<4;j++){
    const a=p.athletes[j]!,s=j<2?'near':'far',old=before[j]!;
    if((a.preparation??0)>.55){m[s==='near'?'nearReadyTicks':'farReadyTicks']++;if(Math.hypot(a.vx,a.vz)>2)m[s==='near'?'nearReadyMoving':'farReadyMoving']++;}
    if(old.stroke&&old.stroke.impact===p.tick&&!old.stroke.madeContact&&!a.stroke?.madeContact)m[s==='near'?'nearMiss':'farMiss']++;
   }
  }
  for(const e of p.events)if(e.kind==='stroke'){
   const n=e.actor==='alex'||e.actor==='mateo';m[n?'nearHits':'farHits']++;m[n?'nearPrep':'farPrep']+=e.preparation??0;m[n?'nearStretch':'farStretch']+=e.stretch;m[n?'nearRecovery':'farRecovery']+=e.recoveryTicks??0;
   if(e.speed>(e.action==='smash'?34:e.action==='bandeja'?22:Infinity)+1e-7)m[n?'nearCappedOver':'farCappedOver']++;
  }
  let last: string|undefined;
  for(const e of p.events)if(e.kind==='coverage'){coverageEvents++;if(last && last!==e.chaser && (last==='alex'||last==='mateo')===(e.chaser==='alex'||e.chaser==='mateo'))switches++;last=e.chaser;}
  const first=p.events.find(e=>e.kind==='stroke');firstReturns+=Number(Boolean(first));firstGlass+=Number(first?.kind==='stroke'&&first.offGlass);
  totalTicks+=p.tick;
  m.points++;m.wins+=Number(p.result?.winner==='near');outcomes.push(p.result?.winner??null);m.replays+=Number(parity(p));
  const t=[...p.events].reverse().find(e=>e.kind==='point');if(t?.kind==='point'&&t.terminal?.kind.includes('error'))m[t.terminal.team==='near'?'nearErrors':'farErrors']++;
 }
 auto.push({stage,v,scene,receiver,...m,switches,coverageEvents,totalTicks,firstReturns,firstGlass,outcomes});
}
console.log(JSON.stringify({note:'D=PR89, E=deep glass projected coordination. One-axis glass uses matched near-side manual wrong-way inputs; auto includes mirrored feed scenarios, same stage fixtures (not swapped rosters).',glass,auto},null,2));
