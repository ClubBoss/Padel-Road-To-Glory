import { expect, it, vi } from 'vitest';
import { bindCourtOrientationPause } from './courtOrientation';
import { CourtJoystick, HELD_FAMILY_V2 } from './joystick';

it('pauses on a standard-only rotation, drops the held gesture and does not pause twice for the same rotation',()=>{
  const legacy=new EventTarget();
  const orientation=Object.assign(new EventTarget(),{type:'portrait-primary',angle:0});
  const court=Object.assign(new EventTarget(),{
    getBoundingClientRect:()=>({left:0,top:0,width:320,height:640}),setPointerCapture(){},hasPointerCapture:()=>false,
  }) as unknown as HTMLElement;
  const stick={style:{setProperty(){},removeProperty(){}}} as unknown as HTMLElement;
  let paused=false;
  const aim=new CourtJoystick(court,stick,()=>!paused,()=>true,true,true,HELD_FAMILY_V2);
  const pause=vi.fn(()=>{paused=true;aim.release();});
  const abort=new AbortController();
  bindCourtOrientationPause(legacy,orientation,true,pause,abort.signal);
  const send=(kind:string,id:number,dy=0)=>court.dispatchEvent(Object.assign(new Event(kind),{pointerId:id,clientX:250,clientY:300+dy,button:0}));
  send('pointerdown',1);send('pointermove',1,-48);
  expect(aim.sampleRacket()).toEqual({held:true});
  Object.assign(orientation,{type:'landscape-primary',angle:90});
  orientation.dispatchEvent(new Event('change'));
  expect(pause).toHaveBeenCalledTimes(1);
  expect(paused).toBe(true);
  send('pointerup',1);
  expect(aim.sampleRacket()).toEqual({held:false});
  expect(aim.sample()).toBeNull();
  paused=false; // Model the only permitted way forward: an explicit Continue.
  legacy.dispatchEvent(new Event('orientationchange'));
  expect(pause).toHaveBeenCalledTimes(1);
  expect(paused).toBe(false);
  Object.assign(orientation,{type:'portrait-primary',angle:0});
  legacy.dispatchEvent(new Event('orientationchange'));
  orientation.dispatchEvent(new Event('change'));
  expect(pause).toHaveBeenCalledTimes(2);
  abort.abort();
  Object.assign(orientation,{type:'landscape-secondary',angle:270});
  orientation.dispatchEvent(new Event('change'));
  expect(pause).toHaveBeenCalledTimes(2);
  aim.destroy();
});

it('retains the legacy route without ScreenOrientation or outside the ordinary checkpointed court',()=>{
  for (const [ordinary,orientation] of [[true,undefined],[false,Object.assign(new EventTarget(),{type:'portrait-primary',angle:0})]] as const){
    const legacy=new EventTarget(),pause=vi.fn(),abort=new AbortController();
    bindCourtOrientationPause(legacy,orientation,ordinary,pause,abort.signal);
    orientation?.dispatchEvent(new Event('change'));
    expect(pause).not.toHaveBeenCalled();
    legacy.dispatchEvent(new Event('orientationchange'));
    expect(pause).toHaveBeenCalledTimes(1);
    abort.abort();
    legacy.dispatchEvent(new Event('orientationchange'));
    expect(pause).toHaveBeenCalledTimes(1);
  }
});
