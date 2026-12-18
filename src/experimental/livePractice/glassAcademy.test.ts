import { expect, it } from 'vitest';
import { stageSetup } from './careerSetup';
import { physicalBuildsV1 } from './physicalV1';
import { academyHref, academyRoute, readAcademy, recordAcademy, clearAcademy, assessBackGlass } from './glassAcademy';
import { PracticePoint, RACKET_COORDINATION_V1 } from './simulation';

it('admits only the exact standalone no-reward glass fixture', () => {
  const [path, raw] = academyHref('en').split('?');
  expect(academyRoute(path!,new URLSearchParams(raw),false,'intermediate')).toBe(true);
  expect(academyRoute(path!,new URLSearchParams(raw),true,'intermediate')).toBe(false);
  for (const suffix of ['&academy1=1','&proof=1','&seed=16','&savekey=foreign','&entry=career','&pairplan=net_pressure','&specialize=agility','&replay=1']) {
    expect(academyRoute(path!,new URLSearchParams(raw + suffix),false,'intermediate')).toBe(false);
  }
  expect(academyRoute('/career/live',new URLSearchParams(raw),false,'intermediate')).toBe(false);
});
it('requires the existing fixed demo to deliver a legal first Alex back-glass return before a true terminal', () => {
  const setup = stageSetup('intermediate').setup;
  const point = new PracticePoint('glass',undefined,setup.styles,physicalBuildsV1(setup),'near',undefined,RACKET_COORDINATION_V1);
  while (!point.result && point.tick < 1800) point.step(null);
  expect(point.result).toBeDefined();
  expect(assessBackGlass(point.events)).toBe('legal');
  expect(assessBackGlass(point.events.filter(e=>e.kind !== 'point'))).toBeUndefined();
  expect(assessBackGlass(point.events.filter(e=>e.kind !== 'surface' || e.wall !== 'rear_near'))).toBeUndefined();
  expect(assessBackGlass(point.events.filter(e=>e.kind !== 'stroke' || e.actor !== 'alex'))).toBeUndefined();
  const first = point.events.findIndex(e=>e.kind === 'stroke' && e.actor === 'alex');
  const bad = point.events.slice(0,first+1);
  bad.push({kind:'point',tick:point.tick,reason:'net',winner:'far'});
  expect(assessBackGlass(bad)).toBeUndefined();
});
it('stores only independent idempotent practice flags and never touches a foreign key', () => {
  const data = new Map<string,string>([['career','keep']]);
  const store = {getItem:(key:string)=>data.get(key)??null,setItem:(key:string,value:string)=>void data.set(key,value),removeItem:(key:string)=>void data.delete(key)};
  expect(readAcademy(store)).toEqual({demo:false,manual:false});
  recordAcademy('demo',store);
  recordAcademy('demo',store);
  expect(readAcademy(store)).toEqual({demo:true,manual:false});
  recordAcademy('manual',store);
  expect(readAcademy(store)).toEqual({demo:true,manual:true});
  expect(data.size).toBe(3);
  clearAcademy(store);
  expect([...data]).toEqual([['career','keep']]);
});

it('current held finesse input can make a legally returned ball with verified command provenance', () => {
  const setup = stageSetup('intermediate').setup;
  const point = new PracticePoint('glass',undefined,setup.styles,physicalBuildsV1(setup),'near',undefined,RACKET_COORDINATION_V1);
  while (!point.result && point.tick < 1800) point.step(null,{x:0,y:.7},{held:true});
  expect(assessBackGlass(point.events)).toBe('command');
});
