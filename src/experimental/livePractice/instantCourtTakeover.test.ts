import {describe,expect,it,vi} from 'vitest';
import {CourtJoystick,HELD_FAMILY_V2} from './joystick';
import {MatchPlayback,slowAutoBetweenPoints} from './playbackSpeed';
import {PracticePoint} from './simulation';

const idle={input:false,commitment:false};
function courtRig() {
  const court=Object.assign(new EventTarget(),{
    getBoundingClientRect:()=>({left:0,top:0,width:320,height:640}),
    setPointerCapture:vi.fn(),hasPointerCapture:()=>false,
  }) as unknown as HTMLElement;
  const stick=()=>({hidden:true,dataset:{},style:{setProperty:vi.fn(),removeProperty:vi.fn()}}) as unknown as HTMLElement;
  const playback=new MatchPlayback();
  playback.select(3,idle);
  let active=true;
  const notice=vi.fn();
  const press=()=>{if(playback.takeover({input:true,commitment:false}))notice();};
  const move=new CourtJoystick(court,stick(),()=>active,x=>x<.6,false,false,undefined,false,undefined,press);
  const aim=new CourtJoystick(court,stick(),()=>active,x=>x>=.6,true,true,HELD_FAMILY_V2,false,undefined,press);
  const send=(type:string,id:number,x:number,button=0)=>court.dispatchEvent(Object.assign(new Event(type),{
    pointerId:id,clientX:x,clientY:300,button,
  }));
  return {move,aim,playback,notice,send,disable:()=>{active=false;}};
}
describe('instant accepted court press at fast Auto pace',()=>{
  it('restores 1× before the next frame even if a movement tap has already ended; no phantom input',()=>{
    const c=courtRig();
    const point=new PracticePoint('reach',16), control=new PracticePoint('reach',16);
    c.send('pointerdown',1,100);
    expect(c.playback.speed).toBe(1);
    c.send('pointerup',1,100);
    expect(c.move.engaged()).toBe(false);
    expect(c.notice).toHaveBeenCalledTimes(1);
    for(let i=0;i<4;i++){
      point.step(c.move.sample(),null,c.aim.sampleRacket());
      control.step(null,null,{held:false});
    }
    expect(point.inputs).toEqual(control.inputs);
    expect(point.athletes).toEqual(control.athletes);
    expect(c.playback.takeover(idle)).toBe(false);
    expect(c.playback.speed).toBe(1);
  });
  it('right touch takes over immediately and its existing tap swing is consumed only once',()=>{
    const c=courtRig();
    c.send('pointerdown',2,250);
    expect(c.playback.speed).toBe(1);
    c.send('pointerup',2,250);
    expect(c.aim.sampleRacket()).toEqual({held:false,swing:null});
    expect(c.aim.sampleRacket()).toEqual({held:false});
    expect(c.notice).toHaveBeenCalledTimes(1);
  });
  it('lets ordinary between-point touch slow finishing Auto without creating a shot or consuming the score beat',()=>{
    const c=courtRig();c.disable(); // controls are deliberately inactive until the next serve
    const ongoing={ordinary:true,phase:'ended',ongoing:true,changeover:false};
    const plain={button:0,target:null};
    const inactive=[{...ongoing,phase:'paused'},{...ongoing,ongoing:false},{...ongoing,ordinary:false},{...ongoing,changeover:true}];
    for(const state of inactive)expect(slowAutoBetweenPoints(c.playback,state,plain)).toBe(false);
    expect(slowAutoBetweenPoints(c.playback,ongoing,{...plain,button:2})).toBe(false);
    expect(slowAutoBetweenPoints(c.playback,ongoing,{button:0,target:{closest:()=>({})} as unknown as EventTarget})).toBe(false);
    expect(c.playback.speed).toBe(3);
    expect(slowAutoBetweenPoints(c.playback,ongoing,plain)).toBe(true);
    expect(c.playback.speed).toBe(1);
    expect(c.move.sample()).toBeNull();
    expect(c.aim.sampleRacket()).toEqual({held:false});
    expect(c.notice).not.toHaveBeenCalled();
  });
  it('ignores disabled and non-primary input; two simultaneous accepted controls notify only once',()=>{
    const c=courtRig();
    c.send('pointerdown',1,100,2);
    expect(c.playback.speed).toBe(3);
    c.send('pointerdown',2,100);
    c.send('pointerdown',3,250);
    expect(c.playback.speed).toBe(1);
    expect(c.notice).toHaveBeenCalledTimes(1);
    const disabled=courtRig();disabled.disable();disabled.send('pointerdown',1,100);disabled.send('pointerdown',2,250);
    expect(disabled.playback.speed).toBe(3);
    expect(disabled.notice).not.toHaveBeenCalled();
  });
});
