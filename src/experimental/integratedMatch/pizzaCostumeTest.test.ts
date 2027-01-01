import { expect,it } from 'vitest';
import { pizzaCostumePixels,pizzaBaseView,pizzaCostumePrototypePack } from './pizzaCostumeTest';
import type { PadelSpritePack } from './spriteAtlas';

function sample(){
  const w=50,h=80,source=new Uint8ClampedArray(w*h*4),mask=new Uint8ClampedArray(source.length);
  const rect=(left:number,top:number,right:number,bottom:number,color:readonly number[],data=source)=>{
    for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++)data.set(color,(y*w+x)*4);
  };
  rect(18,4,32,13,[117,65,34,255]); // head
  rect(13,15,37,34,[35,112,119,255]); // torso and short sleeves
  rect(8,25,12,41,[194,120,80,255]); // left arm
  rect(38,25,42,41,[194,120,80,255]); // right arm
  rect(13,35,37,40,[34,39,62,255]); // shorts waist
  rect(13,41,22,51,[34,39,62,255]);rect(28,41,37,51,[34,39,62,255]); // shorts legs, gap
  rect(13,52,22,69,[194,120,80,255]);rect(28,52,37,69,[194,120,80,255]); // skin
  rect(11,70,22,75,[230,240,238,255]);rect(28,70,39,75,[230,240,238,255]); // shoe
  rect(13,35,37,40,[255,0,0,255],mask);rect(13,41,22,51,[255,0,0,255],mask);rect(28,41,37,51,[255,0,0,255],mask);
  rect(11,70,22,75,[0,255,0,255],mask);rect(28,70,39,75,[0,0,255,255],mask);
  return {source,mask,w,h};
}
it('adds actual apron silhouette only in the empty inner shorts gap, never removes existing alpha or paints skin, hair or hands',()=>{
  const {source,mask,w,h}=sample(),before=new Uint8ClampedArray(source);
  const {pixels,coat,apron,addedFabric,shoes}=pizzaCostumePixels(source,mask,w,h,'front');
  expect(source).toEqual(before);expect(coat).toBeGreaterThan(0);expect(apron).toBeGreaterThan(0);
  expect(shoes).toBeGreaterThan(0);expect(addedFabric).toBeGreaterThan(0);
  let added=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=(y*w+x)*4,a=source[i+3]!,b=pixels[i+3]!;
    if(a!==0)expect(b).toBe(a);
    else if(b!==0){added++;expect(y).toBeGreaterThanOrEqual(41);expect(y).toBeLessThan(52);expect(x).toBeGreaterThan(22);expect(x).toBeLessThan(28);}
    if(y<15||y>=52&&y<70||x<13||x>37)if(y<70)expect(pixels.slice(i,i+4)).toEqual(source.slice(i,i+4));
  }
  expect(added).toBe(addedFabric);
});
it('front and rear garment details differ; rear waist tie never fabricates a front panel',()=>{
  const {source,mask,w,h}=sample();
  const f=pizzaCostumePixels(source,mask,w,h,'front'),r=pizzaCostumePixels(source,mask,w,h,'rear');
  expect(f.pixels).not.toEqual(r.pixels);expect(r.addedFabric).toBe(0);
  expect(pizzaBaseView('s25')).toBe('front');expect(pizzaBaseView('s1')).toBe('rear');
});
it('keeps ordinary environment pack unchanged, no synthetic equipment identity',async()=>{
  const pack={} as PadelSpritePack;
  expect(await pizzaCostumePrototypePack(pack)).toBe(pack);
});

it('preserves the existing painted mixed kit outside the independently selected garment',()=>{
  const {source,mask,w,h}=sample(),painted=new Uint8ClampedArray(source);
  // Unrelated palette/trim differs from the semantic source, just as actual wornSprite.
  const at=(x:number,y:number)=>(y*w+x)*4;
  painted.set([100,120,140,255],at(20,45)); // ordinary short
  painted.set([42,164,192,255],at(15,72)); // ordinary shoe
  painted.set([86,148,72,255],at(25,21)); // ordinary jersey
  const coat=pizzaCostumePixels(source,mask,w,h,'front',{jersey:true},painted);
  expect(coat.coat).toBeGreaterThan(0);expect(coat.apron).toBe(0);expect(coat.shoes).toBe(0);expect(coat.addedFabric).toBe(0);
  expect(coat.pixels.slice(at(20,45),at(20,45)+4)).toEqual(painted.slice(at(20,45),at(20,45)+4));
  expect(coat.pixels.slice(at(15,72),at(15,72)+4)).toEqual(painted.slice(at(15,72),at(15,72)+4));
  const apron=pizzaCostumePixels(source,mask,w,h,'front',{shorts:true},painted);
  expect(apron.apron).toBeGreaterThan(0);expect(apron.coat).toBe(0);expect(apron.shoes).toBe(0);
  expect(apron.pixels.slice(at(25,21),at(25,21)+4)).toEqual(painted.slice(at(25,21),at(25,21)+4));
  const shoes=pizzaCostumePixels(source,mask,w,h,'front',{shoes:true},painted);
  expect(shoes.shoes).toBeGreaterThan(0);expect(shoes.coat).toBe(0);expect(shoes.apron).toBe(0);expect(shoes.addedFabric).toBe(0);
  expect(shoes.pixels.slice(at(20,45),at(20,45)+4)).toEqual(painted.slice(at(20,45),at(20,45)+4));
});
