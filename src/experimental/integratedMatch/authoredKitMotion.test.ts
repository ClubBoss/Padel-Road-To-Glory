import {expect,it} from 'vitest';
import {localCareerUrl} from '../../../scripts/local-career-profile.mjs';
import {authoredKitMotionEnabled,composeAuthoredKitMotion,tintStrokePixels} from './authoredKitMotion';
import type {IdentityActionBank,ProcessedSprite} from './spriteAtlas';
import m from '../../assets/integrated-match/prebaked/manifest.json';
import a from '../../assets/integrated-match/authored-smash/manifest.json';
import {wornMaskRect} from './wornEquipment';
it('preserves ordinary, remote and ambiguous controls',()=>{
 const u=localCareerUrl({profile:'full',unifiedAlpha:true});
 expect(authoredKitMotionEnabled(u.pathname,u.hostname,u.searchParams)).toBe(false);
 u.searchParams.set('authoredKitMotion1','1');expect(authoredKitMotionEnabled(u.pathname,u.hostname,u.searchParams)).toBe(true);
 expect(authoredKitMotionEnabled(u.pathname,'example.com',u.searchParams)).toBe(false);
 u.searchParams.append('authoredKitMotion1','0');expect(authoredKitMotionEnabled(u.pathname,u.hostname,u.searchParams)).toBe(false);
});
it('retains the exact existing sockets, sporting contact, home kit and independent wear masks for all seven poses',()=>{
 const layout=m.layout.alexByJersey, raw=layout.starter.navy;
 const bank=(v:unknown):IdentityActionBank=>Object.fromEntries(Object.entries(v as typeof raw).map(([k,s])=>[k,{...s,frames:s.frames.map(id=>(m.frames as Record<string,unknown>)[id] as ProcessedSprite)}])) as unknown as IdentityActionBank;
 const target=bank(layout.backyard.amber),base=bank(raw), originalTarget=target.smash.frames.slice();
 const patched=composeAuthoredKitMotion(target,base,(s,pose)=>{const f=a.frames[pose];expect([s.width,s.height,s.anchorX,s.anchorY,s.handX,s.handY]).toEqual([f.w,f.h,...f.foot,...f.hand]);return s;});
 expect(target.smash.frames).toEqual(originalTarget);
 for(const k of ['serve','smash'] as const){
   const n=k==='serve'?3:4;
   expect(patched[k].frames.slice(1,n+1)).toEqual(base[k].frames.slice(1,n+1));
   expect(patched[k].frames[0]).toBe(target[k].frames[0]);
   expect(patched[k].contactProgress).toBe(target[k].contactProgress);
   for(const id of raw[k].frames.slice(1,n+1))expect(wornMaskRect(id)).toBeTruthy();
 }
 expect(patched.serve.frames[4]).toBe(target.serve.frames[4]);expect(patched.forehand).toBe(target.forehand);
});
it('keeps alpha, skin, left band and footwear unchanged; changes only jersey and actual right cuff',()=>{
 const w=167,h=294,p=new Uint8ClampedArray(w*h*4),pix=(x:number,y:number)=>p.slice((y*w+x)*4,(y*w+x)*4+4);
 const put=(x:number,y:number,v:number[])=>p.set(v,(y*w+x)*4);
 const teal=[25,117,113,255],navy=[30,37,65,255],skin=[198,130,93,255];put(55,86,teal);put(136,146,navy);put(14,128,navy);put(26,265,teal);put(160,160,skin);put(2,2,[25,117,113,0]);
 tintStrokePixels(p,w,h,w,h,'serve_contact_low','backyard','amber');
 expect([...pix(55,86)]).not.toEqual(teal);expect([...pix(136,146)]).not.toEqual(navy);
 expect([...pix(14,128)]).toEqual(navy);expect([...pix(26,265)]).toEqual(teal);expect([...pix(160,160)]).toEqual(skin);expect([...pix(2,2)]).toEqual([25,117,113,0]);
});
