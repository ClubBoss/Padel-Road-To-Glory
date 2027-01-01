import { expect,it } from 'vitest';
import manifest from '../../assets/integrated-match/prebaked/manifest.json';
import raw from './discomanFabricMasks.json';
import { registeredFabric,rememberFabric,excludeVisibleFabric,mirrorVisibleFabric,copyVisibleFabric } from './discomanFabric';
it('registers two disjoint real source-coordinate fabric masks for every original pose, no unknown pose fallback',()=>{
 expect(Object.keys(raw)).toHaveLength(26);
 for(const [id,entry] of Object.entries(raw)){
  const original=manifest.frames[id as keyof typeof manifest.frames];
  expect([entry.w,entry.h]).toEqual([original.tw,original.th]);
  const mask=registeredFabric(id,entry.w,entry.h)!;
  expect(mask.length).toBe(entry.w*entry.h);
  const counts=[...mask].reduce((a,n)=>{a[n]=(a[n]??0)+1;return a},[0,0,0]);
  expect(counts[1]).toBe(entry.upper.filter((_,i)=>i%2===1).reduce((a,b)=>a+b,0));
  expect(counts[2]).toBe(entry.lower.filter((_,i)=>i%2===1).reduce((a,b)=>a+b,0));
  expect(counts[1]).toBeGreaterThan(75);expect(counts[2]).toBeGreaterThan(250);
  expect(registeredFabric(id,entry.w+1,entry.h)).toBeUndefined();
  expect(registeredFabric(id,entry.w,entry.h)).toBe(mask);
 }
 expect(registeredFabric('not-registered',106,180)).toBeUndefined();
});
it('protects only actual applied fabric from later customization and preserves mirror coordinates',()=>{
 const from={width:3,height:2} as HTMLCanvasElement,to={width:3,height:2} as HTMLCanvasElement;
 const coverage=Uint8Array.from([0,1,0,0,0,1]),parts=Uint8Array.from([2,2,1,1,2,2]);
 rememberFabric(from,coverage);
 excludeVisibleFabric(from,parts);expect([...parts]).toEqual([2,0,1,1,2,0]);
 mirrorVisibleFabric(from,to);const mirrorParts=Uint8Array.from([1,2,2,2,2,1]);excludeVisibleFabric(to,mirrorParts);
 expect([...mirrorParts]).toEqual([1,0,2,0,2,1]);
 const unselected=Uint8Array.from([2,2,2,2,2,2]);excludeVisibleFabric({width:3,height:2} as HTMLCanvasElement,unselected);
 expect([...unselected]).toEqual([2,2,2,2,2,2]);
});

it('a subsequent mixed-kit finish preserves the already registered fabric coverage',()=>{
 const base={width:3,height:2} as HTMLCanvasElement,derived={width:3,height:2} as HTMLCanvasElement;
 rememberFabric(base,Uint8Array.from([1,0,0,0,1,0]));copyVisibleFabric(base,derived);
 const parts=Uint8Array.from([2,2,2,2,2,2]);excludeVisibleFabric(derived,parts);expect([...parts]).toEqual([0,2,2,2,0,2]);
 const wrong={width:2,height:3} as HTMLCanvasElement;copyVisibleFabric(base,wrong);const unchanged=Uint8Array.from([2,2,2,2,2,2]);excludeVisibleFabric(wrong,unchanged);expect([...unchanged]).toEqual([2,2,2,2,2,2]);
});
