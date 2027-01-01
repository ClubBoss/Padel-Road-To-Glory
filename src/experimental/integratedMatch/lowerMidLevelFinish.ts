import type {ArtLevel,LevelArtFamily,LowerMidArtFamily} from '../waveX2/gearLevelArtTest';
type Rgb=readonly [number,number,number];
/** Exact six new registered family recipes, no rarity-based inference. The
 * original six accepted families still use their untouched finish path. */
export const LOWER_MID_TRIM:Readonly<Record<LowerMidArtFamily,readonly [Rgb,Rgb,Rgb]>>={
 'first-serve':[[57,108,178],[230,236,229],[176,202,231]],
 rally:[[89,140,91],[207,214,177],[168,202,141]],
 harbor:[[91,145,194],[230,224,199],[175,210,234]],
 dune:[[184,89,58],[245,223,176],[223,163,102]],
 vortex:[[231,62,61],[230,183,164],[249,128,105]],
 pulse:[[45,163,142],[216,224,193],[242,141,113]],
};
export function isLowerMidFamily(f:LevelArtFamily):f is LowerMidArtFamily{
 return f==='first-serve'||f==='rally'||f==='harbor'||f==='dune'||f==='vortex'||f==='pulse';
}
export function lowerMidFaceFinish(f:LowerMidArtFamily,q:number,u:number,level:ArtLevel,edge:boolean):Rgb|undefined{
 const [base,binding,mark]=LOWER_MID_TRIM[f],a=Math.abs(u);
 let detail=false,construction=false,signature=false;
 if(f==='first-serve'){
  detail=Math.abs(q-.91+u*.45)<.032&&a<.30;construction=Math.abs(q-1.06)<.028&&a<.25;signature=a<.055&&q>1.08&&q<1.24;
 }else if(f==='rally'){
  detail=Math.abs(q-.89-a*.30)<.035&&a<.31;construction=Math.abs(q-1.09+a*.31)<.036&&a<.30;signature=Math.abs(q-1.15-u*.6)<.045&&a<.14;
 }else if(f==='harbor'){
  detail=Math.abs(q-.88+u*.18)<.033&&a<.30;construction=Math.abs(q-1.05+u*.18)<.033&&a<.29;signature=a<.04&&q>1.08&&q<1.24||Math.abs(q-1.21)<.026&&a<.10;
 }else if(f==='dune'){
  detail=Math.abs(q-.91+u*.45)<.035&&a<.30;construction=Math.abs(q-1.06-a*.20)<.035&&a<.30;signature=Math.abs(q-1.15)<.033&&a<.13;
 }else if(f==='vortex'){
  detail=Math.abs(q-.88-u*.8)<.035&&a<.31;construction=Math.abs(q-.99-u*.65)<.035&&a<.28;signature=Math.abs(q-1.14+u*.9)<.05&&a<.16;
 }else{
  detail=Math.abs(q-.94-Math.sin(u*10)*.085)<.035&&a<.30;construction=Math.abs(q-1.10-Math.sin(u*10)*.085)<.033&&a<.27;signature=Math.abs(q-1.18-Math.sin(u*15)*.08)<.045&&a<.18;
 }
 if(level===5&&signature)return mark;
 if(level>=4&&edge)return binding;
 if(detail||level>=3&&construction)return base;
}
export function lowerMidGarmentColor(f:LowerMidArtFamily,slot:'jersey'|'shorts'|'shoes',x:number,y:number,level:ArtLevel):Rgb|undefined{
 const [base,binding,mark]=LOWER_MID_TRIM[f],side=Math.abs(x-.5);
 let detail=false,construction=false,signature=false;
 if(f==='first-serve'){
  detail=side>.29&&y>.12&&y<.58&&Math.abs(x-(x<.5?.15:.85))<.038;construction=side>.25&&y>.46&&y<.83&&Math.abs(x-(x<.5?.23:.77))<.035;signature=Math.abs(y-.24)+Math.abs(x-.67)<.07;
 }else if(f==='rally'){
  detail=side>.21&&Math.abs(y-.34-side*.18)<.045;construction=side>.30&&y>.38&&y<.83&&Math.floor(y*23)%3===0;signature=Math.abs(y-.37-x*.22)<.037&&side<.2;
 }else if(f==='harbor'){
  detail=Math.abs(y-.36)<.034&&side>.14;construction=Math.abs(y-.50)<.033&&side>.12;signature=Math.abs(x-.65)<.038&&y>.18&&y<.36||Math.abs(y-.35)<.026&&Math.abs(x-.65)<.09;
 }else if(f==='dune'){
  detail=side>.2&&Math.abs(y-.43+side*.5)<.04;construction=side>.24&&Math.abs(y-.61+side*.37)<.036;signature=Math.abs(y-.30)<.027&&Math.abs(x-.62)<.1;
 }else if(f==='vortex'){
  detail=Math.abs(y-.41-side*.52)<.032;construction=Math.abs(y-.52-side*.50)<.032;signature=Math.abs(y-.37+x*.45)<.038&&side<.2;
 }else{
  detail=Math.abs(y-.44-Math.sin(x*7)*.12)<.04;construction=Math.abs(y-.58-Math.sin(x*7)*.10)<.036;signature=Math.abs(y-.29-Math.sin(x*12)*.065)<.035&&side<.2;
 }
 if(level===5&&signature)return mark;
 if(level>=4&&(slot==='shoes'?y>.86:y>.92))return binding;
 if(detail||level>=3&&construction)return base;
}
const rgba=(rgb:Rgb)=>'rgb('+rgb.join(',')+')';
/** Draw only within the band/visor crown area; existing recipe and facing
 * geometry are untouched. All marks are normalized to the existing head. */
export function drawLowerMidHeadwear(ctx:CanvasRenderingContext2D,f:LowerMidArtFamily,level:ArtLevel):void{
 const [base,binding,mark]=LOWER_MID_TRIM[f];ctx.strokeStyle=rgba(base);ctx.lineWidth=.055;
 ctx.beginPath();
 if(f==='first-serve'){ctx.moveTo(-.42,.05);ctx.lineTo(.42,.05);}
 else if(f==='rally'){ctx.moveTo(-.42,.06);ctx.lineTo(-.24,.12);ctx.lineTo(0,.04);ctx.lineTo(.24,.12);ctx.lineTo(.42,.06);}
 else if(f==='harbor'){ctx.moveTo(-.42,.07);ctx.quadraticCurveTo(0,.13,.42,.07);}
 else if(f==='dune'){ctx.moveTo(-.42,.09);ctx.quadraticCurveTo(-.15,-.025,.04,.08);ctx.quadraticCurveTo(.22,.14,.42,.06);}
 else if(f==='vortex'){ctx.moveTo(-.42,.12);ctx.lineTo(-.12,.015);ctx.lineTo(.14,.10);ctx.lineTo(.42,.015);}
 else{ctx.moveTo(-.42,.085);ctx.bezierCurveTo(-.2,-.02,.2,.19,.42,.045);}
 ctx.stroke();
 if(level>=3){ctx.strokeStyle=rgba(base);ctx.lineWidth=.035;ctx.beginPath();ctx.moveTo(-.32,.14);ctx.lineTo(.32,.14);ctx.stroke();}
 if(level>=4){ctx.strokeStyle=rgba(binding);ctx.lineWidth=.035;ctx.beginPath();ctx.moveTo(-.34,.02);ctx.lineTo(.34,.02);ctx.stroke();}
 if(level===5){ctx.strokeStyle=rgba(mark);ctx.lineWidth=.05;ctx.beginPath();
  if(f==='pulse'){ctx.moveTo(-.13,.10);ctx.lineTo(-.05,.10);ctx.lineTo(0,.025);ctx.lineTo(.05,.13);ctx.lineTo(.13,.065);}
  else if(f==='harbor'){ctx.moveTo(0,.04);ctx.lineTo(0,.14);ctx.moveTo(-.10,.08);ctx.lineTo(.10,.08);}
  else if(f==='vortex'){ctx.moveTo(-.10,.12);ctx.lineTo(.065,.035);ctx.lineTo(.11,.06);}
  else{ctx.moveTo(-.10,.08);ctx.lineTo(0,.13);ctx.lineTo(.10,.045);}
  ctx.stroke();
 }
}
