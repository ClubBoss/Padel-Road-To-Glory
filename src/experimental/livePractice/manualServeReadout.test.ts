import {expect,it} from 'vitest';
import {PracticePoint,RACKET_MANUAL_SERVICE_LAB_V1,type Aim,type ActorId} from './simulation';
import {fullStamina} from './unifiedStamina';
import {manualServeContactCue,liveReadoutPriority} from './clubhouseLiveCue';
import {shouldClearPriorShotCue,terminalPointCue} from './liveSignalClarity';

function contact(aim:Aim|null,server:ActorId='alex',release=false) {
  const point=new PracticePoint('serve',16,undefined,undefined,'near',{server,attempt:1,deuce:true},RACKET_MANUAL_SERVICE_LAB_V1,undefined,undefined,fullStamina());
  while (!point.hits && point.tick<240) {
    const input=release&&point.tick>=90?null:aim;
    point.step(null,input,{held:!!input});
  }
  const serve=point.events.find(e=>e.kind==='serve')!;
  return {serve,shot:point.events.find(e=>e.kind==='stroke')!};
}
it('acknowledges actual chosen serves, not previews, free movement, released holds or Auto',()=>{
  for(const [aim,cue] of [[{x:0,y:-1},'servedFast'],[{x:0,y:1},'servedSafe'],[{x:1,y:0},'servedPlaced']] as const) {
    const {serve,shot}=contact(aim);
    expect(manualServeContactCue(true,serve,shot)).toBe(cue);
    expect(manualServeContactCue(false,serve,shot)).toBeUndefined();
    expect(manualServeContactCue(true,undefined,shot)).toBeUndefined();
    expect(manualServeContactCue(true,serve,{...shot,tick:shot.tick+1})).toBeUndefined();
    expect(liveReadoutPriority(cue,true,true)).toBe('cue');
    expect(shouldClearPriorShotCue(cue,shot)).toBe(true);
    expect(terminalPointCue(cue,false)).toBeUndefined();
  }
  for(const {serve,shot} of [contact(null),contact({x:0,y:0}),contact({x:1,y:0},'alex',true),contact({x:0,y:1},'mateo'),contact({x:0,y:1},'mia')])
    expect(manualServeContactCue(true,serve,shot)).toBeUndefined();
});
