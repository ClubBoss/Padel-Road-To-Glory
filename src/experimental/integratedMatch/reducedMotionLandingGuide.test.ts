import {expect,it} from 'vitest';
import {computeCourtStageRect,projectCourtToStage} from './courtProjection';
import {PadelMatchRenderer,type MatchRenderFrame} from './PadelMatchRenderer';
import {predictLanding} from '../livePractice/practiceFrame';
import {PracticePoint,RACKET_D23_STAMINA_A633_TECHNIQUES_V2} from '../livePractice/simulation';
import {setupBuilds} from '../livePractice/sportingSetup';
import {liveSeed} from '../liveSettlement/digest';
import {verifyLiveRecord,type LiveMatchRecord} from '../liveSettlement/record';
import {fullStamina} from '../livePractice/unifiedStamina';
import {readFileSync} from 'node:fs';

const landing={kind:'landing' as const,x:2.75,z:-6.1,progress:0.4,color:'#a1ead6'};
const ripple={kind:'bounce' as const,x:-1,z:5,progress:0.2,color:'#ffefac'};
const aim={kind:'aim' as const,x:3,z:-4,progress:0.4,color:'#ff9a5a'};
const frame:MatchRenderFrame={
 source:'live-practice',coordinateMode:'world-3d',framing:'Cplus',phase:0,pointIndex:0,strokeIndex:1,shot:'forehand',activeActorId:null,isHoldingPoint:false,
 visualMode:'premium-v1',ordinaryContactReadability:true,actors:[],
 ball:{position:{mode:'world-3d',x:0,y:1,z:4},visible:true,trail:[],trailColor:'#fff',squash:1},
 floorBounces:[landing,ripple,aim],
};
function marks(frame:MatchRenderFrame,width:number,reducedMotion=true){
 const height=width===320?700:852,stage=computeCourtStageRect(width,height,'Cplus');
 const noop=()=>{};
 const ellipses:Array<{color:string;x:number;y:number;rx:number;alpha:number}>=[];
 const ctx=new Proxy({strokeStyle:'',globalAlpha:1,measureText:()=>({width:12}),createRadialGradient:()=>({addColorStop:noop}),createLinearGradient:()=>({addColorStop:noop}),
 ellipse(x:number,y:number,rx:number){ellipses.push({color:this.strokeStyle,x,y,rx,alpha:this.globalAlpha})}},
 {get(target,key){return Reflect.get(target,key)??noop;},set(target,key,value){return Reflect.set(target,key,value)}}) as unknown as CanvasRenderingContext2D;
 new PadelMatchRenderer().render(ctx,frame,null,width,height,stage,{reducedMotion,elapsedSec:0,showContactOverlay:false});
 return {stage,landing:ellipses.filter(e=>e.color===landing.color),ripple:ellipses.filter(e=>e.color===ripple.color),aim:ellipses.filter(e=>e.color===aim.color)};
}
it('keeps selected semantic landing cue still and readable under reduced motion without ripple or aim animation',()=>{
 for(const width of [320,393]){
  const a=marks(frame,width),later=marks({...frame,floorBounces:[{...landing,progress:0.9},ripple,aim]},width);
  const projected=projectCourtToStage(landing.x,0,landing.z,a.stage,'Cplus');
  expect(a.landing.length).toBeGreaterThan(0);
  expect(a.landing[0]).toMatchObject({x:projected.x,y:projected.y,alpha:0.8});
  expect(a.landing[0]!.rx).toBeGreaterThanOrEqual(6);
  expect(later.landing).toEqual(a.landing);
  expect(a.ripple).toHaveLength(0);
  expect(a.aim).toHaveLength(0);
  expect(marks({...frame,floorBounces:[]},width).landing).toHaveLength(0);
  expect(marks({...frame,ordinaryContactReadability:undefined},width).landing).toHaveLength(0);
  expect(marks({...frame,isHoldingPoint:true},width).landing).toHaveLength(0);
  expect(marks({...frame,ball:{...frame.ball,visible:false}},width).landing).toHaveLength(0);
  expect(marks(frame,width,false).landing.length).toBeGreaterThan(0);
 }
});
const root=process.env.PADEL_AUDIT_DIR;
it.skipIf(!root)('renders the same actual forecast from authenticated fresh and advanced career first attempts',()=>{
 for(const file of ['quality-fresh-signed-carrier.json','premium4-partner-journey-carrier.json']){
  const r=JSON.parse(JSON.parse(JSON.parse(readFileSync(root+'/'+file,'utf8')).row.payload).payload).result.record as LiveMatchRecord;
  expect(verifyLiveRecord(r).ok).toBe(true);
  const a=r.attempts[0]!;
  const p=new PracticePoint('serve',liveSeed(r.setup.seed,0),r.setup.styles,setupBuilds(r.setup,r.scale,0),'near',a.spec,RACKET_D23_STAMINA_A633_TECHNIQUES_V2,undefined,r.setup.opponentPolicyV1,fullStamina());
  let actual:ReturnType<typeof predictLanding>;
  while(!p.result&&p.tick<a.ticks){p.step(null);if(p.hits>0){actual=predictLanding(p);if(actual)break;}}
  expect(actual).toBeDefined();
  const f={...frame,floorBounces:[{...landing,x:actual!.x,z:actual!.z}]};
  for(const width of [320,393]){
   const paint=marks(f,width),xy=projectCourtToStage(actual!.x,0,actual!.z,paint.stage,'Cplus');
   expect(paint.landing[0]).toMatchObject({x:xy.x,y:xy.y});
  }
  process.stdout.write('SIGNED_LANDING '+JSON.stringify({seq:r.setup.seq,tick:p.tick,actual})+'\n');
 }
});
