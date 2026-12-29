import { expect,it } from 'vitest';
import {shotDrillSetup} from './shotDrillSetup';
import {PracticePoint,RACKET_COORDINATION_V1} from './simulation';
import {advanceAcademyShot,academyShotContact,academyShotFeed} from './academyShotMastery';

function play(drill:'lob'|'smash',manual:boolean){
  const {setup,builds}=shotDrillSetup(),p=new PracticePoint(academyShotFeed(drill),undefined,setup.styles,builds,'near',undefined,RACKET_COORDINATION_V1);
  const aim=drill==='lob'?{x:0,y:.7}:{x:.38,y:-.68};
  while(!p.result&&p.tick<1800){if(manual&&p.tick<240)p.step(null,aim,{held:true});else p.step(null)}
  expect(p.result).toBeDefined();return p;
}
it.each(['lob','smash'] as const)('validates actual %s explicit legal first contact and no Auto star, even after losing',drill=>{
  const p=play(drill,true),auto=play(drill,false);
  expect(p.result?.winner).toBe('far');
  expect(academyShotContact(drill,p.events)).toBe('aimed');
  expect(advanceAcademyShot(drill,0,p)).toBe(1);
  expect(advanceAcademyShot(drill,1,p)).toBe(1);
  expect(advanceAcademyShot(drill,0,auto)).toBe(0);
  expect(advanceAcademyShot(drill,0,{...p,seed:17})).toBe(0);
  expect(advanceAcademyShot(drill,0,{...p,events:p.events.filter(e=>e.kind!=='point')})).toBe(0);
  const i=p.events.findIndex(e=>e.kind==='stroke');
  expect(advanceAcademyShot(drill,0,{...p,events:[...p.events.slice(0,i+1),p.events.at(-1)!]})).toBe(0);
  for(const patch of [{actor:'mateo' as const},{action:drill==='smash'?'bandeja' as const:'forehand' as const},{resolved:'auto' as const}]){
    expect(advanceAcademyShot(drill,0,{...p,events:p.events.map((e,j)=>j===i&&e.kind==='stroke'?{...e,...patch}:e)})).toBe(0);
  }
});
