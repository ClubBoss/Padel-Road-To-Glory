import {describe,it,expect,vi} from 'vitest';
import {CourtJoystick,HELD_FAMILY_V2} from './joystick';
import {movementZone,readAimOnLeft,writeAimOnLeft} from './touchLayout';

function twin(swapped:boolean) {
  const width=320;
  const court=Object.assign(new EventTarget(),{getBoundingClientRect:()=>({width,height:560,left:0,top:0}),setPointerCapture:()=>{},hasPointerCapture:()=>false}) as unknown as HTMLElement;
  const stick=()=>({hidden:true,dataset:{},style:{setProperty:vi.fn(),removeProperty:vi.fn()}} as unknown as HTMLElement);
  const movement=new CourtJoystick(court,stick(),()=>true,x=>movementZone(x,swapped),false,false,undefined,false,undefined,undefined,undefined,true);
  const aim=new CourtJoystick(court,stick(),()=>true,x=>!movementZone(x,swapped),true,true,HELD_FAMILY_V2,true);
  const sample=()=>({move:movement.sample(),aim:aim.sample(),racket:aim.sampleRacket()});
  const send=(type:string,pointerId:number,dx=0,dy=0)=>{
    const fraction=pointerId===1?(swapped?.75:.25):(swapped?.23:.77);
    court.dispatchEvent(Object.assign(new Event(type),{pointerId,clientX:Math.round(width*fraction)+dx,clientY:270+dy,button:0}));
  };
  const trace=[sample()];
  send('pointerdown',1);send('pointermove',1,26,12);
  send('pointerdown',2);send('pointermove',2,-17,-37);
  trace.push(sample());
  // Cross the split with a captured movement thumb; never acquire the other action.
  send('pointermove',1,120,4);trace.push(sample());
  send('pointerup',1,120,4);trace.push(sample());
  send('pointermove',2,0,0);trace.push(sample());  // neutral cancel
  send('pointerup',2);trace.push(sample());
  send('pointerdown',2);send('pointerup',2);trace.push(sample()); // tap to swing
  send('pointerdown',1);send('pointermove',1,-33,15);send('pointercancel',1);trace.push(sample());
  movement.destroy();aim.destroy();return trace;
}
describe('ordinary Premium touch layout',()=>{
  it('retains the 60% movement and 40% aim zones and mirrors only ownership',()=>{
    expect([0,.599,.6,1].map(x=>movementZone(x,false))).toEqual([true,true,false,false]);
    expect([0,.4,.401,1].map(x=>movementZone(x,true))).toEqual([false,false,true,true]);
  });
  it('preserves the actual decoded two-thumb input including drag across split, release, neutral cancel and tap',()=>{
    const direct=twin(false);expect(twin(true)).toEqual(direct);
    expect(direct[1].move?.x).toBeGreaterThan(0);expect(direct[1].aim?.z).toBeLessThan(0);
    expect(direct[1].racket.held).toBe(true);expect(direct[3].move).toBeNull();
    expect(direct[4].racket.held).toBe(false);expect(direct[6].racket.swing).toBeNull();
    expect(direct.at(-1)?.move).toBeNull();
  });
  it('defaults to right-hand aim, persists opt-in, recovers from blocked storage',()=>{
    const values=new Map<string,string>();const s={getItem:(k:string)=>values.get(k)??null,setItem:(k:string,v:string)=>{values.set(k,v);},removeItem:(k:string)=>{values.delete(k);}};
    expect(readAimOnLeft(s)).toBe(false);writeAimOnLeft(true,s);expect(readAimOnLeft(s)).toBe(true);expect(values.size).toBe(1);
    writeAimOnLeft(false,s);expect(values.size).toBe(0);
    const fail=()=>{throw Error('blocked');};expect(readAimOnLeft({getItem:fail})).toBe(false);expect(()=>writeAimOnLeft(true,{setItem:fail,removeItem:fail})).not.toThrow();
  });
});

it('uses the saved aim side for every disposable academy shot drill, not unrelated warmups',async()=>{
  const {practiceUsesAimPreference}=await import('./touchLayout');
  for(const drill of ['glass','volley','lob','smash'] as const) expect(practiceUsesAimPreference(false,undefined,drill)).toBe(true);
  expect(practiceUsesAimPreference(true,5,undefined)).toBe(true);
  expect(practiceUsesAimPreference(true,6,undefined)).toBe(true);
  expect(practiceUsesAimPreference(false,undefined,undefined)).toBe(false);
  expect(practiceUsesAimPreference(true,4,undefined)).toBe(false);
});
