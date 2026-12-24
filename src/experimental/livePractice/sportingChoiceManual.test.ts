import { expect, it } from 'vitest';
import { PracticePoint, type RacketVersion, type PracticeEvent, RACKET_MANUAL_CATALOGUE_CAREER_V1 as V5, RACKET_SPORTING_CHOICE_CAREER_V1 as V6 } from './simulation';
import { fullStamina } from './unifiedStamina';
import { playAuthoredContact as play, glassCounterContact as glass, flatDriveContact as ground, type AuthoredContact } from './ordinaryTechniqueContactFixture';

const volley:AuthoredContact = {
  seed: 16, action:'volley_fh',
  ball:{x:-1.75,y:1.55,z:1.5,vx:-.8,vy:-1.25,vz:15,hitter:'far',bounced:false,offGlass:false},
  places:[{x:-1.8,z:1.77},{x:2.3,z:4.7},{x:-2.8,z:-9},{x:1.8,z:-8.8}]
};
const angle={progression:{endurance:0,angle:true},techniqueLoadoutV1:{profile:'ordinary-techniques-v1' as const,active:[{id:'soft_angle' as const,tier:1 as const}]}};
const normal={progression:{endurance:0,angle:false},techniqueLoadoutV1:{profile:'ordinary-techniques-v1' as const,active:[]}};
const manual=(x:number,y:number)=>({explicit:true as const,aim:{x,y}});
const diagonal=manual(.88,-.20);
it('a prepared short cross-court volley keeps its declared stroke and exact landing aim, but can take pace off it',()=>{
  const off=play(volley,V6,normal,diagonal), on=play(volley,V6,angle,diagonal);
  expect(off).toEqual(play(volley,V5,angle,diagonal));
  expect(on.own).toMatchObject({technique:'soft_angle', requested:'pressure',resolved:'pressure',action:off.own.action,target:off.own.target,tick:off.own.tick,preparation:off.own.preparation});
  expect(on.own.speed).toBeLessThan(off.own.speed);
  expect(on.bounce).toMatchObject({team:'far',surface:'floor'});
});
it('does not borrow an Auto target or turn a lob, long drive, same-side ball, central hit, unprepared contact or neutral tap into a soft angle',()=>{
  for (const held of [manual(.88,.5),manual(.88,-.7),manual(-.88,-.20),manual(.1,-.2),{explicit:true as const},undefined])
    expect(play(volley,V6,angle,held)).toEqual(play(volley,V5,angle,held));
  const rushed={...volley,preparation:0.1};
  expect(play(rushed,V6,angle,diagonal)).toEqual(play(rushed,V5,angle,diagonal));
});

// This second carrier uses the genuine two-stick input adapter and engine
// windup. Only the incoming rally is authored; no injected swing, career
// unlock, reward, or counted tournament result.
function heldVolley(version:RacketVersion, equipped:boolean, aim:{x:number,y:number}) {
  const p=new PracticePoint('serve',16,{near:'balanced',far:'balanced'},
    {alex:{power:7,agility:5,control:5,...(equipped?angle:normal)}},
    'near',{server:'mia',deuce:true,attempt:1},version,undefined,{version:1,far:['all_rounder','defensive_retriever']},fullStamina());
  p.tick=150; p['lastHit']=147;
  Object.assign(p['serveState']!,{phase:'flight',settled:true});
  Object.assign(p.ball,{x:-1.7,y:1.14,z:-4.8,vx:-.2,vy:3.0,vz:15,hitter:'far',bounced:false,offGlass:false});
  p.athletes.forEach((actor,i)=>Object.assign(actor,volley.places[i],{vx:0,vz:0,stroke:null,staminaV1:.88}));
  while(!p.result && p.tick<220 && !p.events.some(e=>e.kind==='stroke' && e.actor==='alex'))
    p.step({x:0,z:0},aim,{held:true});
  return p.events.find((e):e is Extract<PracticeEvent,{kind:'stroke'}>=>e.kind==='stroke'&&e.actor==='alex');
}
it('accepts the shallow diagonal through the real held-gesture and contact adapter',()=>{
  // Both angles signal shallow pressure. If cushioning the ball makes the
  // reply easier, retain the exact old stroke rather than forcing activation.
  const command={x:.75,y:-.23};
  const off=heldVolley(V5,true,command),on=heldVolley(V6,true,command);
  expect(heldVolley(V6,false,command)).toEqual(off);
  expect(on).toMatchObject({technique:'soft_angle',requested:'pressure',resolved:'pressure',action:off?.action,target:off?.target,tick:off?.tick});
  expect(on!.speed).toBeLessThan(off!.speed);
  expect(heldVolley(V6,true,diagonal.aim)).toEqual(heldVolley(V5,true,diagonal.aim));
});

it('manual Net Rush cannot create a second shot without substituting a landing target; Auto and explicit remain exact on its own',()=>{
  const rush={progression:{endurance:0,angle:false,tendency:'net_attacker' as const},techniqueLoadoutV1:{profile:'ordinary-techniques-v1' as const,active:[{id:'net_rush' as const,tier:1 as const}]}};
  for (const input of [diagonal,manual(.7,.3),undefined]) expect(play(volley,V6,rush,input)).toEqual(play(volley,V5,rush,input));
});
it('the entire autonomous ordinary service rally keeps V5 events, inputs, ball and result',()=>{
  function autoPoint(v:RacketVersion){
    const p=new PracticePoint('serve',16,{near:'balanced',far:'balanced'},{alex:{power:7,agility:5,control:5,...angle}},
      'near',{server:'mia',deuce:true,attempt:1},v,undefined,{version:1,far:['all_rounder','defensive_retriever']},fullStamina());
    while(!p.result&&p.tick<2200)p.step(null);
    expect(p.result).toBeTruthy();
    return {events:p.events,ball:p.ball,result:p.result,inputs:p.inputs};
  }
  expect(autoPoint(V6)).toEqual(autoPoint(V5));
});

it('retains the exact three already-supported Manual technique trajectories',()=>{
  const deep:AuthoredContact={...ground,places:[{x:-2,z:7.67},ground.places[1],ground.places[2],ground.places[3]],ball:{...ground.ball,z:7.5}};
  const overhead:AuthoredContact={seed:16,action:'bandeja',ball:{x:-.76,y:1.89,z:3.45,vx:-.8,vy:-1.25,vz:9,hitter:'far',bounced:false,offGlass:false},places:[{x:-.85,z:3.76},{x:2.3,z:4.7},{x:-2.8,z:-5},{x:-.95,z:-5.2}]};
  for(const [id,fixture] of [['glass_counter',glass],['flat_drive',deep],['overhead_finish',overhead]] as const){
    const learned={progression:{endurance:0,angle:false},techniqueLoadoutV1:{profile:'ordinary-techniques-v1' as const,active:[{id,tier:3 as const}]}};
    const before=play(fixture,V5,learned,manual(.82,-.82));
    expect(before.own.technique).toBe(id);
    expect(play(fixture,V6,learned,manual(.82,-.82))).toEqual(before);
  }
});
