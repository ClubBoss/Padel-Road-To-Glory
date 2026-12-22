import { expect,it,vi } from 'vitest';
import { playAuthoredContact,flatDriveContact } from '../livePractice/ordinaryTechniqueContactFixture';
import { RACKET_D23_STAMINA_A633_TECHNIQUES,RACKET_D23_STAMINA_TECHNIQUES,type PracticeEvent } from '../livePractice/simulation';
import { a633ContactRiskVisual, blocksA633SpatialRisk } from '../livePractice/a633Presentation';
import { projectA633AimRegion,renderA633AimRegion } from './a633AimRegion';
import { COURT_WORLD,projectCourtToStage } from './courtProjection';

const build={progression:{endurance:0,angle:false},techniqueLoadoutV1:{profile:'ordinary-techniques-v1',active:[]}} as const;
const aim={x:1,y:.7};
const shot=(control:number,power:number)=>playAuthoredContact({...flatDriveContact,control,power},RACKET_D23_STAMINA_A633_TECHNIQUES,build,{explicit:true,aim});
const stage={x:0,y:0,width:320,height:425};

it('projects the actual bounded contact spread at matched legal Manual contacts, with high Control narrowing the same target',()=>{
  const a=shot(5,7), b=shot(7,5);
  expect(a.own).toMatchObject({actor:'alex',tick:b.own.tick,requested:'finesse',target:b.own.target});
  expect(a.risk!.aim).toEqual(b.risk!.aim);
  expect(b.risk!.lateralHalfSpan).toBeLessThan(a.risk!.lateralHalfSpan);
  expect(b.risk!.depthHalfSpan).toBeLessThan(a.risk!.depthHalfSpan);
  const gate=(contact:typeof a)=>a633ContactRiskVisual({active:true,phase:'live',pace:1,priority:false,tick:contact.own.tick+1,visibleAfter:-1,risk:contact.risk,events:[contact.own]});
  expect(gate(a)).toEqual(a.risk);
  expect(gate(b)).toEqual(b.risk);
  for(const width of [320,393]) {
    const rect={...stage,width};
    const pa=projectA633AimRegion(gate(a)!,rect,'Cplus')!,pb=projectA633AimRegion(gate(b)!,rect,'Cplus')!;
    const spread=(p:typeof pa)=>Math.max(...p.corners.map(v=>v.x))-Math.min(...p.corners.map(v=>v.x));
    expect(spread(pb)).toBeLessThan(spread(pa));
    expect(pa.corners[0]).toEqual(projectCourtToStage(a.risk!.aim.x-a.risk!.lateralHalfSpan,0,a.risk!.aim.z-a.risk!.depthHalfSpan,rect,'Cplus'));
    expect(pa.floor[0]).toEqual(projectCourtToStage(-COURT_WORLD.HALF_W,0,-COURT_WORLD.HALF_L,rect,'Cplus'));
  }
});

it('clears on later contact, terminal, cancellation, resumed or non-A633 play, and never invents Auto spread',()=>{
  const a=shot(5,7), t=a.own.tick;
  const base={active:true,phase:'live',pace:1,priority:false,tick:t,visibleAfter:-1,risk:a.risk,events:[a.own]};
  expect(a633ContactRiskVisual(base)).toEqual(a.risk);
  for(const cue of ['manualLob','manualReturn','appliedTechnique','lob','recovery','smash'])expect(blocksA633SpatialRisk(cue)).toBe(false);
  for(const cue of ['fault','winner','netTouch','whiff'])expect(blocksA633SpatialRisk(cue)).toBe(true);
  expect(a633ContactRiskVisual({...base,tick:t+31})).toEqual(a.risk);
  for(const delta of [{active:false},{phase:'paused'},{phase:'ended'},{pace:2},{priority:true},{visibleAfter:t},{tick:t-1},{tick:t+32},{commandPhase:'holding'},{commandPhase:'committed'},{events:[]},
    {events:[a.own,{...a.own,tick:t+1,actor:'mia'}]},{events:[a.own,{...a.own,tick:t+1,actor:'alex',resolved:'auto'}]},
    {events:[a.own,{kind:'point',tick:t+1,winner:'far',reason:'net'} as PracticeEvent]}] as const)expect(a633ContactRiskVisual({...base,...delta})).toBeUndefined();
  const auto=playAuthoredContact(flatDriveContact,RACKET_D23_STAMINA_A633_TECHNIQUES,build);
  expect(auto.risk).toBeUndefined();
  const historical=playAuthoredContact(flatDriveContact,RACKET_D23_STAMINA_TECHNIQUES,build,{explicit:true,aim});
  expect(historical.risk).toBeUndefined();
});

it('clips the real uncertainty envelope to the opponent floor, with a static dashed contrast outline, never a target reticle',()=>{
  const a=shot(5,7).risk!;
  const edge={...a,aim:{x:4.9,z:-9.9},lateralHalfSpan:0.5,depthHalfSpan:0.6,overlapsSideWall:true,overlapsRearWall:true};
  const p=projectA633AimRegion(edge,stage,'Cplus')!;
  // The outside corner is retained, not replaced by a fake closed legal boundary.
  expect(p.corners[1]!.x).toBeGreaterThan(p.floor[1]!.x);
  const stub={save:vi.fn(),restore:vi.fn(),beginPath:vi.fn(),moveTo:vi.fn(),lineTo:vi.fn(),closePath:vi.fn(),clip:vi.fn(),fill:vi.fn(),stroke:vi.fn(),setLineDash:vi.fn(),lineWidth:0,fillStyle:'',strokeStyle:''};
  renderA633AimRegion(stub as unknown as CanvasRenderingContext2D,edge,stage,'Cplus',true);
  expect(stub.clip).toHaveBeenCalledTimes(1);
  expect(stub.setLineDash).toHaveBeenCalledWith([3,3]);
  expect(stub.stroke).toHaveBeenCalledTimes(2);
  expect(stub.strokeStyle).toBe('#fff5c9');
  expect(stub.restore).toHaveBeenCalledTimes(1);
  expect(projectA633AimRegion({...edge,lateralHalfSpan:NaN},stage,'Cplus')).toBeUndefined();
});
