import { stageSetup, STAGE_IDS } from '../src/experimental/livePractice/careerSetup';
import { physicalBuildsV1, upgradePhysicalFixture } from '../src/experimental/livePractice/physicalV1';
import { PracticePoint, RACKET_HELD_V1, RACKET_PREP_B, RACKET_PREP_C, replayPoint, reachOf, type ScenarioId, type PracticeEvent, type Athlete } from '../src/experimental/livePractice/simulation';
import { advanceBall } from '../src/experimental/livePractice/ball';
const versions={A:RACKET_HELD_V1,B:RACKET_PREP_B,C:RACKET_PREP_C} as const;
const avg=(a:number[])=>a.length?+(a.reduce((x,y)=>x+y,0)/a.length).toFixed(4):null;
type Hit=Extract<PracticeEvent,{kind:'stroke'}>;
const first=(p:PracticePoint)=>p.events.find((e):e is Hit=>e.kind==='stroke');
const make=(scene:ScenarioId,seed:number,stage:typeof STAGE_IDS[number],v:keyof typeof versions,upgrade?:string)=>{
 const setup=upgradePhysicalFixture(stageSetup(stage).setup,upgrade??null);
 return new PracticePoint(scene,seed,undefined,physicalBuildsV1(setup),'near',undefined,versions[v]);
};
const natural=[];
for(const stage of STAGE_IDS)for(const scene of ['reach','glass','high','short','prep_attack','prep_volley'] as const){
 for(const v of ['A','B','C'] as const)for(const policy of ['auto','tap','timely','premature','always','cancel'] as const){
  let alex=0,partner=0,miss=0,glass=0,win=0,parity=0,legal=0;
  const speeds:number[]=[],preps:number[]=[],recoveries:number[]=[],errors:number[]=[],margins:number[]=[],ticks:number[]=[],travel:number[]=[];
  for(let i=0;i<12;i++){
   const seed=16+i*7919;
   const ref=make(scene,seed,stage,'A');
   while(!ref.result&&ref.tick<240&&!ref.athletes[0]!.stroke)ref.step(null);
   const start=ref.athletes[0]!.stroke?.start??110;
   const p=make(scene,seed,stage,v);
   let held=false,consumed=false;
   while(!p.result&&p.tick<900){
    const t=p.tick+1;
    const a=p.athletes[0]!;
    if(a.stroke?.explicit)consumed=true;
    const on=policy==='timely'?Math.max(73,start-(scene==='prep_attack'?22:9)):73;
    held=policy==='always'||(policy==='timely'||policy==='premature')&&!consumed&&t>=on||policy==='cancel'&&t>=73&&t<90;
    p.step(null,held?{x:.1,y:-.9}:null,{held,...(policy==='tap'&&t===start?{swing:null}:{})});
   }
   const e=first(p);if(e?.actor==='alex'){alex++;glass+=Number(e.offGlass);speeds.push(e.speed);preps.push(e.preparation??0);recoveries.push(e.recoveryTicks??0);margins.push(reachOf(p.athletes[0]!)-e.reach);ticks.push(e.tick);
    const next=p.events.slice(p.events.indexOf(e)+1);
    const floor=next.find(x=>x.kind==='stroke'||(x.kind==='surface'&&x.surface==='floor'));
    if(floor?.kind==='surface'&&floor.team==='far'&&e.target){legal++;errors.push(Math.hypot(floor.x-e.target.x,floor.z-e.target.z));}
   }else if(e?.actor==='mateo')partner++;
   miss+=p.events.filter(e=>e.kind==='whiff').length;win+=Number(p.result?.winner==='near');travel.push(p.athletes[0]!.travel);
   parity+=Number(JSON.stringify(replayPoint(JSON.parse(JSON.stringify(p.replayData()))).replayData())===JSON.stringify(p.replayData()));
  }
  natural.push({stage,scene,v,policy,n:12,alex,partner,glass,miss,win,parity,legal,pace:avg(speeds),prep:avg(preps),recovery:avg(recoveries),error:avg(errors),margin:avg(margins),tick:avg(ticks),travel:avg(travel)});
 }
}
// Non-saturated glass stress: replayable late start / wrong-way first steps,
// then Auto movement; same input for all variants, no teleport or geometry mutation.
const glassStress=[];
for(const stage of STAGE_IDS)for(const delay of [0,6,12,18,24,30])for(const v of ['A','B','C'] as const)for(const policy of ['free','premature','timely'] as const){
 let alex=0,partner=0,noReturn=0,glass=0,parity=0;
 const margins:number[]=[],ticks:number[]=[],before:number[]=[],recoveries:number[]=[];
 for(let i=0;i<8;i++){
  const p=make('glass',16+i*7919,stage,v);
  const x=p.athletes[0]!.x;let consumed=false;
  while(!p.result&&p.tick<240){
   const t=p.tick+1;
   if(p.athletes[0]!.stroke?.explicit)consumed=true;
   const held=!consumed&&(policy==='premature'&&t>=73||policy==='timely'&&t>=Math.max(100,110+delay*2));
   p.step(t>=73&&t<73+delay?{x:1,z:0}:null,held?{x:-.3,y:.8}:null,{held});
   if(t===100)before.push(Math.abs(p.athletes[0]!.x-x));
   if(first(p))break;
  }
  const e=first(p);
  if(e?.actor==='alex'){alex++;glass+=Number(e.offGlass);margins.push(reachOf(p.athletes[0]!)-e.reach);ticks.push(e.tick);recoveries.push(e.recoveryTicks??0);}
  else if(e?.actor==='mateo')partner++;else noReturn++;
  parity+=Number(JSON.stringify(replayPoint(JSON.parse(JSON.stringify(p.replayData()))).replayData())===JSON.stringify(p.replayData()));
 }
 glassStress.push({stage,delay,v,policy,n:8,alex,partner,noReturn,glass,margin:avg(margins),tick:avg(ticks),recovery:avg(recoveries),displacement:avg(before),parity});
}
// Matched synthetic contact diagnostic: only preparation, stage and normal +1 differ.
// Real kernel flight, not fabricated outcomes; not a human or full rally test.
const contacts=[];
for(const stage of STAGE_IDS)for(const v of ['A','B','C'] as const)for(const action of ['smash','volley_fh','lob'] as const)for(const prep of [0,.5,1])for(const upgrade of [undefined,'power']){
 const pace:number[]=[],errors:number[]=[],recoveries:number[]=[];
 for(let i=0;i<32;i++){
  const p=make('reach',16+i*7919,stage,v,upgrade);
  const a=p.athletes[0]!;
  Object.assign(a,{x:0,z:3.5,vx:0,vz:0,travel:0});
  Object.assign(p.ball,{x:.2,y:action==='smash'?2.2:1.2,z:3.3,vx:0,vy:-1,vz:10,hitter:'far',offGlass:false,bounced:false});
  const access=p as unknown as {aimIntent:{x:number;y:number};aimUntil:number;hit:(actor:Athlete,s:{action:string;start:number;impact:number;end:number;madeContact:boolean;preparation:number})=>{target?:{x:number;z:number}}};
  access.aimIntent={x:.1,y:action==='lob'?.9:-.9};access.aimUntil=Infinity;
  const stroke={action,start:0,impact:0,end:15,madeContact:false,preparation:prep};
  const shot=access.hit(a,stroke);
  pace.push(Math.hypot(p.ball.vx,p.ball.vy,p.ball.vz));recoveries.push(stroke.end);
  const b={...p.ball};let floor:{x:number;z:number}|undefined;
  for(let j=0;j<300&&!floor;j++){const end=advanceBall(b,1/60,c=>{if(c.surface==='floor'&&c.team==='far'&&!floor)floor=c;});if(end&&!floor)break;}
  if(floor&&shot.target)errors.push(Math.hypot(floor.x-shot.target.x,floor.z-shot.target.z));
 }
 contacts.push({stage,v,action,prep,upgrade:upgrade??'none',n:32,legal:errors.length,pace:avg(pace),error:avg(errors),recovery:avg(recoveries)});
}
console.log(JSON.stringify({note:'Natural full points, replayable glass wrong-way delay, and matched synthetic kernel contacts. A is original held version; B/C same preparation and targeting, C mobility only.',natural,glassStress,contacts},null,2));
