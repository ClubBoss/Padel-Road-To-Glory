import { PracticePoint,RACKET_HELD_V1,RACKET_PREP_B,RACKET_PREP_C,RACKET_CAPABILITY_V1,reachOf,replayPoint,type Athlete,type Builds,type PracticeEvent,type RacketVersion,type Aim } from '../src/experimental/livePractice/simulation';
import { stageSetup,STAGE_IDS } from '../src/experimental/livePractice/careerSetup';
import { physicalBuildsV1,physicalAxisV1 } from '../src/experimental/livePractice/physicalV1';
import { advanceBall,driveToCapped } from '../src/experimental/livePractice/ball';
const versions={A:RACKET_HELD_V1,B:RACKET_PREP_B,C:RACKET_PREP_C,D:RACKET_CAPABILITY_V1} as const;
type Stage=typeof STAGE_IDS[number];type Hit=Extract<PracticeEvent,{kind:'stroke'}>;
type Shot={action:'smash'|'volley_fh'|'lob'|'bandeja';start:number;impact:number;end:number;madeContact:boolean;preparation:number};
type Access={aimIntent:Aim;aimUntil:number;hit:(actor:Athlete,stroke:Shot)=>{target:{x:number;z:number}};directedTarget:(actor:Athlete,ball:PracticePoint['ball'],action:Shot['action'],aim:Aim)=>{arc:number;target:{x:number;z:number}}};
const avg=(a:number[])=>a.length?+(a.reduce((x,y)=>x+y,0)/a.length).toFixed(5):null;
const speed=(b:PracticePoint['ball'])=>Math.hypot(b.vx,b.vy,b.vz);
const parity=(p:PracticePoint)=>{const q=replayPoint(JSON.parse(JSON.stringify(p.replayData())));return JSON.stringify(q.replayData())===JSON.stringify(p.replayData())&&JSON.stringify(q.athletes)===JSON.stringify(p.athletes)&&JSON.stringify(q.ball)===JSON.stringify(p.ball);};
const build=(stage:Stage,axis?:'power'|'agility'|'control',earned?:number):Builds=>{
 const s=stageSetup(stage).setup,b=physicalBuildsV1(s);
 return axis&&earned!==undefined?{...b,alex:{...b.alex!,[axis]:physicalAxisV1(earned)}}:b;
};
function matched(v:RacketVersion,b:Builds,seed:number,action:Shot['action'],prep:number,pressure=false){
 const p=new PracticePoint('reach',seed,undefined,b,'near',undefined,v);
 const a=p.athletes[0]!;
 Object.assign(a,{x:0,z:3.5,vx:pressure?2.1:0,vz:pressure?-1:0,travel:pressure?24:0});
 Object.assign(p.ball,{x:pressure?.60:.2,y:action==='smash'?2.2:action==='bandeja'?1.7:1.2,z:3.3,vx:0,vy:-1,vz:pressure?22:10,hitter:'far',offGlass:false,bounced:false});
 const k=p as unknown as Access;
 const aim={x:.1,y:action==='lob'?.9:-.9};
 k.aimIntent=aim;k.aimUntil=Infinity;
 const target=k.directedTarget(a,p.ball,action,aim);
 const n={...p.ball};
 const cap=action==='smash'?34:action==='bandeja'?22:Infinity;
 driveToCapped(n,target.target.x,target.target.z,target.arc,a.team,cap);
 const stroke={action,start:0,impact:0,end:15,madeContact:false,preparation:prep};
 const shot=k.hit(a,stroke),pace=speed(p.ball),ball={...p.ball};
 let floor:{x:number;z:number}|undefined;
 for(let j=0;j<300&&!floor;j++){
  const end=advanceBall(ball,1/60,c=>{if(c.surface==='floor'&&c.team==='far'&&!floor)floor=c;});
  if(end&&!floor)break;
 }
 return {pace,fullPrepCappedReference:speed(n),recovery:stroke.end,legal:!!floor,error:floor?Math.hypot(floor.x-shot.target.x,floor.z-shot.target.z):null,overCap:pace>cap+1e-7};
}
const contacts=[];
for(const stage of STAGE_IDS)for(const v of ['C','D'] as const)
 for(const action of ['smash','volley_fh','lob','bandeja'] as const)for(const prep of [0,.5,1])for(const delta of [0,1,5]){
  const earned=stageSetup(stage).setup.athletes[0].effective.power;
  const b=build(stage,'power',earned+delta),r=Array.from({length:32},(_,i)=>matched(versions[v],b,16+i*7919,action,prep));
  contacts.push({stage,v,action,prep,delta,n:r.length,pace:avg(r.map(x=>x.pace)),fullPrepCappedReference:avg(r.map(x=>x.fullPrepCappedReference)),legal:r.filter(x=>x.legal).length,error:avg(r.flatMap(x=>x.error===null?[]:[x.error])),overCap:r.filter(x=>x.overCap).length,recovery:avg(r.map(x=>x.recovery))});
 }
// Across the real stage earned values, keep every other capability at early.
const oneAxis=[];
for(const axis of ['power','control','agility'] as const)for(const stage of STAGE_IDS)for(const delta of [0,1,5]){
 const earned=stageSetup(stage).setup.athletes[0].effective[axis]+delta,b=build('early',axis,earned);
 const r=Array.from({length:64},(_,i)=>matched(versions.D,b,16+i*7919,axis==='power'?'smash':'volley_fh',1,axis!=='power'));
 oneAxis.push({axis,stage,delta,earned,hero:b.alex,n:r.length,pace:avg(r.map(x=>x.pace)),fullPrepCappedReference:avg(r.map(x=>x.fullPrepCappedReference)),legal:r.filter(x=>x.legal).length,error:avg(r.flatMap(x=>x.error===null?[]:[x.error])),recovery:avg(r.map(x=>x.recovery))});
}
const glass=[];
for(const stage of STAGE_IDS)for(const delta of [0,1,5]){
 const earned=stageSetup(stage).setup.athletes[0].effective.agility+delta,b=build('early','agility',earned);
 for(const delay of Array.from({length:17},(_,i)=>i+5))for(const intensity of [.25,.5,.75,1]){
  let alex=0,partner=0,miss=0,replays=0;const margins:number[]=[],ticks:number[]=[],recovery:number[]=[];
  for(let i=0;i<8;i++){
   const p=new PracticePoint('glass',16+i*7919,undefined,b,'near',undefined,versions.D);
   while(!p.result&&p.tick<240&&!p.events.some(e=>e.kind==='stroke')){
    const t=p.tick+1;p.step(t>=73&&t<73+delay?{x:intensity,z:0}:null);
   }
   const e=p.events.find((e):e is Hit=>e.kind==='stroke');
   if(e?.actor==='alex'){alex++;margins.push(reachOf(p.athletes[0]!)-e.reach);ticks.push(e.tick);recovery.push(e.recoveryTicks??0);}
   else if(e?.actor==='mateo')partner++;else miss++;
   replays+=Number(parity(p));
  }
  glass.push({stage,delta,earned,delay,intensity,n:8,alex,partner,miss,margin:avg(margins),tick:avg(ticks),recovery:avg(recovery),replays});
 }
 const p=new PracticePoint('glass',16,undefined,b,'near',undefined,versions.D);
 while(p.tick<72)p.step(null);
 const start=p.athletes[0]!.x;for(let i=0;i<30;i++)p.step({x:1,z:0},null,{held:true});
 glass.push({stage,delta,earned,displacement:p.athletes[0]!.x-start});
}
const recovery=[];
for(const stage of STAGE_IDS)for(const delta of [0,1,5]){
 const earned=stageSetup(stage).setup.athletes[0].effective.agility+delta,b=build('early','agility',earned);
 const rows=[];
 for(let i=0;i<13;i++){
  const p=new PracticePoint('reach',16,undefined,b,'near',undefined,versions.D);
  const a=p.athletes[0]!;
  Object.assign(a,{x:0,z:3.5,vx:0,vz:0,travel:0});
  const meters=.2+i*.06;
  Object.assign(p.ball,{x:meters,y:1.2,z:3.5,vx:0,vy:-1,vz:10,hitter:'far',offGlass:false,bounced:false});
  const k=p as unknown as Access;
  k.aimIntent={x:.1,y:-.9};k.aimUntil=Infinity;
  const stroke={action:'volley_fh' as const,start:0,impact:0,end:15,madeContact:false,preparation:.5};
  k.hit(a,stroke);
  rows.push({meters,legalReach:meters<=reachOf(a),recoveryTicks:stroke.end});
 }
 recovery.push({stage,delta,earned,rows,mean:avg(rows.map(r=>r.recoveryTicks))});
}
const auto=[];
for(const stage of STAGE_IDS)for(const [v,version] of Object.entries(versions))for(const scene of ['reach','glass','high','short','prep_attack','prep_volley'] as const){
 const m={wins:0,points:0,nearHits:0,farHits:0,nearMiss:0,farMiss:0,nearPrep:0,farPrep:0,nearStretch:0,farStretch:0,nearRecovery:0,farRecovery:0,nearReadyMoving:0,farReadyMoving:0,nearReadyTicks:0,farReadyTicks:0,nearErrors:0,farErrors:0,nearCappedOver:0,farCappedOver:0,replays:0};const outcomes=[];
 for(let i=0;i<12;i++){
  const p=new PracticePoint(scene,16+i*7919,undefined,build(stage),'near',undefined,version);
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
  m.points++;m.wins+=Number(p.result?.winner==='near');outcomes.push(p.result?.winner??null);m.replays+=Number(parity(p));
  const t=[...p.events].reverse().find(e=>e.kind==='point');if(t?.kind==='point'&&t.terminal?.kind.includes('error'))m[t.terminal.team==='near'?'nearErrors':'farErrors']++;
 }
 auto.push({stage,v,scene,...m,outcomes});
}
console.log(JSON.stringify({note:'D = exact cap only, A/B/C historical; Auto policy unchanged. One-axis tests keep other actors and axes at early. Glass stress uses actual inputs, no teleport; contacts are synthetic matched executions.',contacts,oneAxis,glass,recovery,auto},null,2));
