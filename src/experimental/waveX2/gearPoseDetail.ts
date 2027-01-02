import type { ArchiveSlot } from '../bplus/archive';

type Box={x:number;y:number;w:number;h:number};
type Point={x:number;y:number};
type Prop=Box&{angle:number;anchorX:number;anchorY:number;scale:number;hand:Point;sweetX:number;sweetY:number};
export interface PoseDetailGeometry {
 readonly body:Box;readonly racket:Prop;readonly head?:Box;
}
export type PoseCrop={x:number;y:number;size:number};

/** Selected-slot magnification of an existing composed ready pose only.
 * Coordinates stay in the source square; no re-rendered hero, gear or held prop. */
export function poseDetailCrop(slot:ArchiveSlot,geometry:PoseDetailGeometry,canvasSize:number):PoseCrop{
 const b=geometry.body,r=geometry.racket;
 const pos=(fx:number,fy:number):Point=>({x:b.x+b.w*fx,y:b.y+b.h*fy});
 const rotated=(x:number,y:number):Point=>{
  const dx=x*r.scale,dy=y*r.scale,c=Math.cos(r.angle),s=Math.sin(r.angle);
  return {x:r.hand.x+dx*c-dy*s,y:r.hand.y+dx*s+dy*c};
 };
 let a:Point,z:Point;
 if(slot==='racket'){
  const points=[rotated(-r.anchorX,-r.anchorY),rotated(r.w-r.anchorX,-r.anchorY),rotated(-r.anchorX,r.h-r.anchorY),rotated(r.w-r.anchorX,r.h-r.anchorY)];
  a={x:Math.min(...points.map(p=>p.x)),y:Math.min(...points.map(p=>p.y))};z={x:Math.max(...points.map(p=>p.x)),y:Math.max(...points.map(p=>p.y))};
 }else if(slot==='overgrip'){
  const tip=rotated(r.sweetX*.32,r.sweetY*.32),butt=rotated(-r.sweetX*.12,-r.sweetY*.12);
  // Include the fist and the actually visible wrapped lower shaft.
  const p=b.h*.065;
  a={x:Math.min(tip.x,butt.x)-p,y:Math.min(tip.y,butt.y)-p};z={x:Math.max(tip.x,butt.x)+p,y:Math.max(tip.y,butt.y)+p};
 }else if(slot==='wristband'){
  const h=geometry.head;
  if(h){a={x:h.x-h.w*.85,y:h.y-h.w*1.35};z={x:h.x+h.w*1.85,y:h.y+h.h+h.w*.8};}
  else {a=pos(.15,-.1);z=pos(.85,.30);}
 }else if(slot==='jersey'){a=pos(.03,.12);z=pos(.97,.59);}
 else if(slot==='shorts'){a=pos(.10,.45);z=pos(.90,.76);}
 else {a=pos(.03,.79);z=pos(.97,1);}
 const size=Math.min(canvasSize,Math.max(canvasSize*.17,(z.x-a.x)*1.12,(z.y-a.y)*1.12));
 const bound=(n:number)=>Math.max(0,Math.min(canvasSize-size,n));
 return {x:bound((a.x+z.x-size)/2),y:bound((a.y+z.y-size)/2),size};
}
