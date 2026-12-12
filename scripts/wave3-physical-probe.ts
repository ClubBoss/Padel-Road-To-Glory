import { stageSetup, STAGE_IDS } from '../src/experimental/livePractice/careerSetup';
import { setupBuilds } from '../src/experimental/livePractice/sportingSetup';
import { physicalBuildsV1, upgradePhysicalFixture } from '../src/experimental/livePractice/physicalV1';
import { PracticePoint, RACKET_V1, RACKET_HELD_V1, reachOf, replayPoint } from '../src/experimental/livePractice/simulation';
import { advanceBall } from '../src/experimental/livePractice/ball';

const avg=(xs:number[])=>xs.length?+(xs.reduce((a,b)=>a+b,0)/xs.length).toFixed(4):null;
const rows=[];
const timing=[];
for(const stage of STAGE_IDS){
 const setup=stageSetup(stage).setup;
 for(const variant of ['control','physical','power','agility','control+1']){
  const candidate=variant!=='control';
  const s=upgradePhysicalFixture(setup,variant==='control+1'?'control':variant);
  const builds=candidate?physicalBuildsV1(s):setupBuilds(s);
  const make=(scene:'reach'|'glass',seed:number)=>new PracticePoint(scene,seed,undefined,builds,'near',undefined,candidate?RACKET_V1:undefined);
  const shotResults=[];
  for(const kind of ['pace','precision']){
   const errors:number[]=[],speeds:number[]=[];
   for(let i=0;i<128;i++){
    const p:any=make('reach',1001+i*7919);
    const a=p.athletes[0];Object.assign(a,{x:0,z:3.5,vx:0,vz:0,travel:0});
    Object.assign(p.ball,{x:.2,y:kind==='pace'?2.2:1.2,z:3.3,vx:0,vy:-1,vz:10,hitter:'far',offGlass:false,bounced:false});
    p.aimIntent={x:0,y:kind==='pace'?-1:.45};p.aimUntil=Infinity;
    p.hit(a,{action:kind==='pace'?'smash':'forehand',start:0,impact:0,end:15,madeContact:false});
    speeds.push(Math.hypot(p.ball.vx,p.ball.vy,p.ball.vz));
    const b={...p.ball};let floor:any=null;
    for(let j=0;j<300&&!floor;j++){const end=advanceBall(b,1/60,c=>{if(c.surface==='floor'&&c.team==='far'&&!floor)floor=c;});if(end&&!floor)break;}
    if(floor)errors.push(Math.hypot(floor.x,floor.z+(kind==='pace'?8.2:7.8)));
   }
   shotResults.push({kind,speed:avg(speeds),error:avg(errors),legal:errors.length,n:128});
  }
  const move=make('reach',1001);const a=move.athletes[0]!;move.tick=72;const x=a.x,z=a.z;
  for(let i=0;i<30;i++)move.step({x:-1,z:0});
  const arrivals:number[]=[],margins:number[]=[];let glass=0,partner=0;
  for(let i=0;i<32;i++){
   const p=make('glass',1001+i*7919);
   while(!p.result&&p.tick<1200){
    const n=p.events.length;p.step(null);
    const e=p.events.slice(n).find(e=>e.kind==='stroke');
    if(e?.kind==='stroke'){if(e.actor==='alex'){glass+=Number(e.offGlass);arrivals.push(e.tick);margins.push(reachOf(p.athletes[0]!)-e.reach);}else if(e.actor==='mateo')partner++;break;}
   }
  }
  rows.push({stage,variant,build:builds.alex,shotResults,displacement:avg([Math.hypot(a.x-x,a.z-z)]),glass,partner,arrivalTick:avg(arrivals),contactMargin:avg(margins)});
 }
 const builds=physicalBuildsV1(setup);
 for(const scheme of ['release','held']){
  for(const offset of [-12,-6,0,6,12]){
   let available=0,success=0,whiff=0,noCommit=0,parity=0;
   for(let i=0;i<32;i++){
    const seed=1001+i*7919;
    const make=()=>new PracticePoint('reach',seed,undefined,builds,'near',undefined,scheme==='held'?RACKET_HELD_V1:RACKET_V1);
    const auto=make();
    while(!auto.result&&auto.tick<300&&!auto.athletes[0]!.stroke)auto.step(null);
    const start=auto.athletes[0]!.stroke?.start;if(!start)continue;
    available++;
    const p=make();const actionAt=Math.max(73,start+offset);const intent={x:.25,y:.75};
    while(!p.result&&p.tick<actionAt+100){
     const t=p.tick+1;
     p.step(null,scheme==='held'&&t>=actionAt?intent:null,scheme==='held'?{held:t>=actionAt}:{held:false,...(t===actionAt?{swing:intent}:{})});
    }
    const shot=p.events.find(e=>e.kind==='stroke'&&e.actor==='alex'&&e.requested);
    const miss=p.events.some(e=>e.kind==='whiff');
    if(shot)success++;else if(miss)whiff++;else noCommit++;
    if(JSON.stringify(replayPoint(JSON.parse(JSON.stringify(p.replayData()))).replayData())===JSON.stringify(p.replayData()))parity++;
   }
   timing.push({stage,scheme,offset,available,success,whiff,noCommit,parity});
  }
 }
}
console.log(JSON.stringify({note:'128 matched synthetic comfortable contacts per cell; 32 glass first-contact seeds; 32 natural reach timing seeds, conditioned on an automatic Alex windup. No career outcomes calibrated.',rows,timing},null,2));
