// Six authored local TEST racket faces. q=1 at registered sweet spot; u transverse.
// Same recipe feeds high-resolution card composition and native registered prop.
// Shape, alpha, grip, shaft, physical anchors and unrelated models stay unchanged.
import type {ArtLevel} from '../waveX2/gearLevelArtTest';
type RGB=readonly [number,number,number];
type Family='metro'|'harbor'|'dune'|'vortex'|'protector'|'pulse';
export const P1_FAMILY:Readonly<Record<string,Family>>={
 'r:racket:rare:drive':'metro','r:racket:rare:precision':'harbor','r:racket:rare:allround':'dune',
 'r:racket:epic:drive':'vortex','r:racket:epic:precision':'protector','r:racket:epic:allround':'pulse',
};
export const P1_PALETTES:Record<Family,{dark:RGB;base:RGB;panel:RGB;trim:RGB;metal:RGB}>={
 metro:{dark:[25,37,54],base:[49,73,102],panel:[221,101,39],trim:[238,180,101],metal:[219,229,233]},
 harbor:{dark:[21,36,53],base:[41,63,91],panel:[218,202,162],trim:[101,150,181],metal:[240,229,192]},
 dune:{dark:[87,47,33],base:[164,91,62],panel:[221,199,154],trim:[204,123,78],metal:[244,225,183]},
 vortex:{dark:[24,22,30],base:[52,42,51],panel:[207,43,58],trim:[238,126,104],metal:[230,193,191]},
 protector:{dark:[27,40,60],base:[58,86,130],panel:[164,181,201],trim:[79,139,195],metal:[227,236,239]},
 pulse:{dark:[18,65,66],base:[35,116,108],panel:[216,116,87],trim:[105,195,161],metal:[219,231,199]},
};
export function p1FaceColor(family:Family,u:number,q:number,level:ArtLevel,edge=false):RGB {
 const p=P1_PALETTES[family],x=u/.40,y=(q-1)/.40,a=Math.abs(x),b=Math.abs(y),r=Math.hypot(x,y);
 let c=p.base;
 switch(family){
 case 'metro':{
  const d=y+.80*x;
  c=d>.30?p.panel:d<-.40?p.dark:p.base;
  if(level>=2&&Math.abs(d-.25)<.10)c=p.trim;
  if(level>=3&&d<-.20&&d>-.37)c=p.panel;
  if(level>=4&&Math.abs(d-.50)<.055)c=p.metal;
  if(level===5&&x<-.12&&Math.abs(y-.10+.80*x)<.075)c=p.metal;break;
 }
 case 'harbor':{
  const d=y-.16*Math.cos(x*3.1);
  c=d>.32?p.panel:d<-.45?p.dark:p.base;
  if(level>=2&&Math.abs(d-.24)<.07)c=p.trim;
  if(level>=3&&d<-.19&&d>-.39)c=p.panel;
  if(level>=4&&Math.abs(d-.09)<.05)c=p.metal;
  if(level===5&&Math.abs(x)<.08&&y>.25&&y<.70)c=p.dark;break;
 }
 case 'dune':{
  const d=y-.28*Math.cos((x+.2)*2.7);
  c=d>-.02?p.panel:d<-.55?p.dark:p.base;
  if(level>=2&&Math.abs(d+.05)<.115)c=p.dark;
  if(level>=3&&d>.36&&d<.55)c=p.trim;
  if(level>=4&&Math.abs(d-.31)<.085)c=p.metal;
  if(level===5&&Math.hypot(x+.18,y-.43)<.24)c=p.dark;break;
 }
 case 'vortex':{
  const t=Math.atan2(y,x),s=Math.sin(t*2.0-r*4.1);
  c=r>.20&&s>.25?p.panel:s<-.60?p.dark:p.base;
  if(level>=2&&r>.25&&s>.05&&s<.24)c=p.trim;
  if(level>=3&&r>.22&&s<-.60)c=p.panel;
  if(level>=4&&r>.37&&Math.abs(s-.38)<.12)c=p.metal;
  if(level===5&&r>.65&&Math.abs(s+.30)<.16)c=p.trim;break;
 }
 case 'protector':{
  const h=Math.max(a*.87+b*.5,b);
  c=h>.57?p.panel:h>.45?p.dark:p.base;
  if(level>=2&&h>.44&&h<.54)c=p.trim;
  if(level>=3&&h>.20&&h<.32)c=p.panel;
  if(level>=4&&h>.72&&h<.79)c=p.metal;
  if(level===5&&h<.12)c=p.metal;break;
 }
 case 'pulse':{
  const d=y-.30*Math.sin(x*3.1);
  c=d>.27?p.trim:d<-.40?p.dark:p.base;
  if(Math.abs(d-.18)<.14)c=p.panel;
  if(level>=2&&Math.abs(d+.36)<.08)c=p.trim;
  if(level>=3&&Math.abs(d+.20)<.12)c=p.panel;
  if(level>=4&&Math.abs(d+.02)<.052)c=p.metal;
  if(level===5&&Math.abs(d-.42)<.06)c=p.metal;break;
 }
 }
 if(edge)return level>=4?p.metal:level>=2?p.trim:p.dark;
 return c;
}
export function finishP1Racket(data:Uint8ClampedArray,w:number,h:number,anchor:{width:number;height:number;anchorX:number;anchorY:number;sweetSpotOffsetX:number;sweetSpotOffsetY:number},id:string,level:ArtLevel){
 const family=P1_FAMILY[id];if(!family)return data;
 const dx=anchor.sweetSpotOffsetX,dy=anchor.sweetSpotOffsetY,d2=dx*dx+dy*dy;if(d2<=0)return data;
 const out=new Uint8ClampedArray(data),projection=Math.abs(dx)>Math.abs(dy)*.35?.83:1;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=(y*w+x)*4;if(data[i+3]!<180)continue;
  const px=(x+.5)*anchor.width/w-anchor.anchorX,py=(y+.5)*anchor.height/h-anchor.anchorY;
  const q=(px*dx+py*dy)/d2,u=(-px*dy+py*dx)/d2/projection;
  if(q<.62||Math.abs(u)>.48)continue;
  const edge=x>0&&x<w-1&&y>0&&y<h-1&&[i-4,i+4,i-w*4,i+w*4].some(j=>data[j+3]===0);
  // Preserve actual dark perforations and shaft/handle alpha.
  if(!edge&&data[i]===15&&data[i+1]===16&&data[i+2]===26)continue;
  const c=p1FaceColor(family,u,q,level,edge);out.set(c,i);
 }
 return out;
}
