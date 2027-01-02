import { expect,it } from 'vitest';
import { literalWardrobePixels } from './literalWardrobeTest';
import { pizzaCostumePixels } from './pizzaCostumeTest';
const families=['Street Stop','Table Ace','Iron Survivor','Court Chord','Disco Set'] as const;
function sample(){
 const w=50,h=80,source=new Uint8ClampedArray(w*h*4),mask=new Uint8ClampedArray(source.length);
 const rect=(l:number,t:number,r:number,b:number,color:readonly number[],data=source)=>{
  for(let y=t;y<=b;y++)for(let x=l;x<=r;x++)data.set(color,(y*w+x)*4);
 };
 rect(18,4,32,13,[117,65,34,255]);rect(13,15,37,34,[35,112,119,255]);
 rect(8,25,12,41,[194,120,80,255]);rect(38,25,42,41,[194,120,80,255]);
 rect(13,35,37,40,[34,39,62,255]);rect(13,41,22,51,[34,39,62,255]);rect(28,41,37,51,[34,39,62,255]);
 rect(13,52,22,66,[194,120,80,255]);rect(28,52,37,66,[194,120,80,255]);
 rect(13,67,22,69,[230,240,238,255]);rect(28,67,37,69,[230,240,238,255]);
 rect(11,70,22,75,[230,240,238,255]);rect(28,70,39,75,[230,240,238,255]);
 rect(13,35,37,40,[255,0,0,255],mask);rect(13,41,22,51,[255,0,0,255],mask);rect(28,41,37,51,[255,0,0,255],mask);
 rect(11,70,22,75,[0,255,0,255],mask);rect(28,70,39,75,[0,0,255,255],mask);
 return {source,mask,w,h};
}
it('preserves alpha, hand and skin; each family produces its own garment motifs and only selected slot writes',()=>{
 const {source,mask,w,h}=sample(),matches=new Set<string>();
 const at=(x:number,y:number)=>(y*w+x)*4;
 for(const family of families){
  const full=literalWardrobePixels(source,mask,w,h,'s25',{jersey:family,shorts:family,shoes:family});
  expect(full.count.jersey).toBeGreaterThan(0);expect(full.count.shorts).toBeGreaterThan(0);expect(full.count.shoes).toBeGreaterThan(0);
  matches.add(Array.from(full.pixels).join(','));
  for(let i=3;i<source.length;i+=4)expect(full.pixels[i]).toBe(source[i]);
  for(const [x,y] of [[23,8],[9,35],[40,35],[18,60],[31,60]])expect(full.pixels.slice(at(x,y),at(x,y)+4)).toEqual(source.slice(at(x,y),at(x,y)+4));
  const only=literalWardrobePixels(source,mask,w,h,'s25',{jersey:family});
  expect(only.count.shorts).toBe(0);expect(only.count.shoes).toBe(0);
  expect(only.pixels.slice(at(18,45),at(18,45)+4)).toEqual(source.slice(at(18,45),at(18,45)+4));
  expect(only.pixels.slice(at(16,72),at(16,72)+4)).toEqual(source.slice(at(16,72),at(16,72)+4));
 }
 expect(matches.size).toBe(5);
});
it('retains the exact accepted Pizza compositor and combines arbitrary family slots independently',()=>{
 const {source,mask,w,h}=sample();
 const p=pizzaCostumePixels(source,mask,w,h,'front');
 expect(literalWardrobePixels(source,mask,w,h,'s25',{jersey:'Pizza Maestro',shorts:'Pizza Maestro',shoes:'Pizza Maestro'}).pixels).toEqual(p.pixels);
 const j=literalWardrobePixels(source,mask,w,h,'s25',{jersey:'Street Stop'});
 const m=literalWardrobePixels(source,mask,w,h,'s25',{jersey:'Street Stop',shorts:'Court Chord',shoes:'Iron Survivor'});
 expect(m.pixels.slice(0,w*35*4)).toEqual(j.pixels.slice(0,w*35*4));
 expect(m.count.shorts).toBeGreaterThan(0);expect(m.count.shoes).toBeGreaterThan(0);
});

it('keeps work-boot sole dark instead of borrowing the safety vest reflective stripe',()=>{
 const {source,mask,w,h}=sample();
 const boots=literalWardrobePixels(source,mask,w,h,'s25',{shoes:'Street Stop'});
 const i=(73*w+35)*4;
 expect(boots.pixels[i]).toBeLessThan(100);expect(boots.pixels[i+1]).toBeLessThan(90);expect(boots.pixels[i+2]).toBeLessThan(80);
});

it('keeps dark source seams and distinct metallic light in Disco fabric instead of repainting all shorts silver',()=>{
 const {source,mask,w,h}=sample(),at=(x:number,y:number)=>(y*w+x)*4;
 source.set([16,22,27,255],at(18,42));
 source.set([165,166,170,255],at(19,42));
 const out=literalWardrobePixels(source,mask,w,h,'s25',{shorts:'Disco Set'}).pixels;
 const light=(i:number)=>.299*out[i]!+.587*out[i+1]!+.114*out[i+2]!;
 expect(light(at(18,42))).toBeLessThan(65);
 expect(light(at(19,42))-light(at(18,42))).toBeGreaterThan(60);
 expect(out[at(18,42)+3]).toBe(255);
});
