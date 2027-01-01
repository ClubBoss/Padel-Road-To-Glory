declare const __PADEL_ALPHA_ART_LOCAL__: boolean;
import {isUpperLevelFamily,drawUpperHeadwearFinish} from '../integratedMatch/gearLevelUpperFinish';
import { isLowerMidFamily,drawLowerMidHeadwear } from '../integratedMatch/lowerMidLevelFinish';
import { levelArtFamily, type ArtLevel } from '../waveX2/gearLevelArtTest';
import { isMirroredBody } from '../integratedMatch/strokePoses';
import type { ProcessedSprite } from '../integratedMatch/spriteAtlas';
import { courtHeroParts } from './courtHero';
import { HAIR } from './heroLook';
import type { HeadwearRecipe } from './headwearTest';

export interface HeadBounds {readonly x:number;readonly y:number;readonly w:number;readonly h:number}
export function headBounds(parts:Uint8Array,width:number,height:number):HeadBounds|undefined {
  if(parts.length!==width*height)return;
  let left=width,right=-1,top=height,bottom=-1;
  for(let p=0;p<parts.length;p++)if(parts[p]===HAIR){const x=p%width,y=Math.floor(p/width);left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
  if(right<left||bottom<top)return;
  return {x:left/width,y:top/height,w:(right-left+1)/width,h:(bottom-top+1)/height};
}
const bounds=new WeakMap<HTMLCanvasElement,HeadBounds|undefined>();
/** One cached anchor per real painted frame, not per item or animation tick. */
export function courtHeadBounds(sprite:ProcessedSprite):HeadBounds|undefined {
  const c=sprite.canvas;
  if(bounds.has(c))return bounds.get(c);
  let result:HeadBounds|undefined;
  try{const ctx=c.getContext('2d');if(ctx)result=headBounds(courtHeroParts(ctx.getImageData(0,0,c.width,c.height).data,c.width,c.height),c.width,c.height);}catch{/* keep original body */}
  bounds.set(c,result);return result;
}
export type HeadFacing='left'|'right'|'front'|'rear';
// Same 26 registered frame sizes used by the authored kit and grip pose bank.
// Human-reviewed actual head crops; every one of the 170 kit frames shares one
// size. Unknown/new frames retain a conservative hidden forward brim.
const facingByFrame:Readonly<Record<string,HeadFacing>>={
 '211x359':'right','233x368':'rear','259x387':'right','182x395':'left',
 '189x368':'rear','213x357':'right','307x396':'left','300x391':'right',
 '288x383':'right','168x405':'right','204x398':'right','144x293':'right',
 '167x294':'right','150x293':'right','255x398':'right','280x402':'right',
 '213x390':'right','314x372':'right','231x432':'right','267x416':'right',
 '306x369':'right','182x306':'left','144x347':'right','166x296':'right',
 '167x296':'right','202x369':'front',
};
export function courtHeadFacing(sprite:ProcessedSprite):HeadFacing {
 const facing=facingByFrame[sprite.width+'x'+sprite.height]??'rear';
 if(!isMirroredBody(sprite))return facing;
 return facing==='left'?'right':facing==='right'?'left':facing;
}
export const staticHeadBounds=(pose:'home'|'showcase'):HeadBounds=>pose==='home'
  ?{x:33/112,y:3/290,w:46/112,h:39/290}
  :{x:77/240,y:18/600,w:80/240,h:92/600};

const rgb=(color:readonly number[])=>'rgb('+color.join(',')+')';
/** Maximum extra top space, used by menu fitting only. Court props draw outside
 * original body canvas without altering the registered foot or hand anchors. */
export const headwearTop=(recipe:HeadwearRecipe,head:HeadBounds,width:number,height:number)=>
  head.y*height+head.h*height*.32-head.w*width*(recipe.kind==='mirrorball'?1.03:recipe.kind==='toque'?1.23:recipe.kind==='helmet'||recipe.kind==='cap'?.68:['hardhat','outdoor-helmet','trilby'].includes(recipe.kind)?.76:0);

export function drawHeadwear(ctx:CanvasRenderingContext2D,recipe:HeadwearRecipe,head:HeadBounds,x:number,y:number,w:number,h:number,facing:HeadFacing='front',level:ArtLevel=1):void {
  const hw=head.w*w,hh=head.h*h;
  if(hw<=0||hh<=0)return;
  ctx.save();ctx.translate(x+(head.x+head.w*.5)*w,y+head.y*h+hh*.32);ctx.scale(hw,hw);
  ctx.lineJoin='round';ctx.lineCap='round';ctx.lineWidth=.045;ctx.strokeStyle='#19222b';ctx.fillStyle=rgb(recipe.body);
  const finish=()=>{ctx.fill();ctx.stroke();};
  ctx.beginPath();
  if(recipe.kind==='mirrorball'){
    // Closed opaque wearable, separate from the actor. No paint/look mutation.
    // Hair anchor is upper head; extend sphere below it to cover face.
    const cy=.40,r=.96;
    const sheen=ctx.createRadialGradient(-.32,cy-.37,.02,.10,cy+.13,r*1.13);
    sheen.addColorStop(0,'#e5f0f7');sheen.addColorStop(.52,'#9eb5c9');sheen.addColorStop(1,'#485e75');
    ctx.beginPath();ctx.arc(0,cy,r,0,Math.PI*2);ctx.fillStyle=sheen;finish();
    ctx.save();ctx.clip();
    // Latitude rows use thinner facets towards sphere poles. Silver/blue
    // reflection is directional, not a bright flat checkerboard.
    for(let row=-7;row<=7;row++)for(let col=-8;col<=8;col++){
      const ty=row*.132,tx=col*.132+(row%2)*.026;
      const n=Math.sqrt(Math.max(0,1-(tx/r)**2-(ty/r)**2));
      if(!n)continue;
      const light=Math.max(76,Math.min(222,128+n*47-tx*30-ty*22+((row*3+col*5+120)%7-3)*3));
      const spark=(row===-3&&col===-3)||(row===-2&&col===-4);
      ctx.fillStyle=spark?'#ecf7ff':rgb([Math.round(light),Math.round(light+10),Math.round(light+18)]);
      ctx.fillRect(tx,cy+ty,.121,.121);
    }
    ctx.restore();
    ctx.strokeStyle='#344b61';ctx.lineWidth=.034;ctx.beginPath();ctx.arc(0,cy,r,0,Math.PI*2);ctx.stroke();
  }else if(recipe.kind==='band'){
    ctx.moveTo(-.54,-.02);ctx.quadraticCurveTo(0,.045,.54,-.02);ctx.lineTo(.54,.19);ctx.quadraticCurveTo(0,.28,-.54,.19);ctx.closePath();finish();
    ctx.strokeStyle=rgb(recipe.accent);ctx.lineWidth=.065;ctx.beginPath();ctx.moveTo(-.45,.12);ctx.quadraticCurveTo(0,.2,.45,.12);ctx.stroke();
    if(recipe.detail==='retro-band'){ctx.beginPath();ctx.moveTo(-.45,.015);ctx.quadraticCurveTo(0,.07,.45,.015);ctx.stroke();}
  }else if(recipe.kind==='visor'||recipe.kind==='cap'){
    // Open-top visor leaves the hair intact; cap has a visible fabric dome.
    // Only clearly registered side/frontal views project the brim.
    if(recipe.kind==='cap'){
      ctx.moveTo(-.53,.09);ctx.quadraticCurveTo(-.65,-.64,0,-.64);ctx.quadraticCurveTo(.65,-.64,.53,.09);ctx.quadraticCurveTo(0,.2,-.53,.09);ctx.closePath();finish();
      ctx.strokeStyle=rgb(recipe.accent);ctx.lineWidth=.04;ctx.beginPath();ctx.moveTo(-.19,-.5);ctx.quadraticCurveTo(-.03,-.3,0,.07);ctx.stroke();
    }else{
      ctx.moveTo(-.53,-.06);ctx.quadraticCurveTo(0,-.14,.53,-.06);ctx.lineTo(.53,.17);ctx.quadraticCurveTo(0,.25,-.53,.17);ctx.closePath();finish();
    }
    if(facing!=='rear'){
      ctx.strokeStyle='#19222b';ctx.fillStyle=rgb(recipe.accent);ctx.lineWidth=.035;ctx.beginPath();
      if(facing==='front'){
        ctx.moveTo(-.49,.12);ctx.quadraticCurveTo(0,.04,.49,.12);ctx.lineTo(.68,.32);ctx.quadraticCurveTo(0,.5,-.68,.32);ctx.closePath();
      }else{
        const side=facing==='right'?1:-1;
        ctx.moveTo(.14*side,.11);ctx.quadraticCurveTo(.4*side,.065,.57*side,.13);ctx.lineTo(1.0*side,.24);ctx.quadraticCurveTo(.78*side,.43,.31*side,.29);ctx.closePath();
      }
      finish();
    }
  }else if(recipe.kind==='toque'){
    ctx.moveTo(-.43,.09);ctx.lineTo(-.44,-.48);ctx.bezierCurveTo(-.89,-.65,-.69,-1.04,-.35,-.89);
    ctx.bezierCurveTo(-.32,-1.17,.12,-1.18,.19,-.89);ctx.bezierCurveTo(.59,-1.07,.83,-.72,.44,-.49);
    ctx.lineTo(.43,.09);ctx.quadraticCurveTo(0,.2,-.43,.09);ctx.closePath();finish();
    ctx.strokeStyle=rgb(recipe.accent);ctx.beginPath();ctx.moveTo(-.2,-.8);ctx.lineTo(-.15,-.19);ctx.moveTo(.14,-.79);ctx.lineTo(.17,-.19);ctx.stroke();
  }else if(recipe.kind==='hardhat'){
    ctx.moveTo(-.60,.06);ctx.quadraticCurveTo(-.61,-.57,-.05,-.67);
    ctx.quadraticCurveTo(.60,-.60,.60,.06);ctx.lineTo(.73,.16);ctx.quadraticCurveTo(0,.28,-.73,.16);ctx.closePath();finish();
    ctx.strokeStyle=rgb(recipe.accent);ctx.lineWidth=.06;ctx.beginPath();ctx.moveTo(-.14,-.60);ctx.quadraticCurveTo(-.07,-.22,0,.08);ctx.stroke();
    ctx.strokeStyle='#fff0bb';ctx.lineWidth=.036;ctx.beginPath();ctx.moveTo(-.36,-.18);ctx.lineTo(-.27,-.44);ctx.stroke();
  }else if(recipe.kind==='outdoor-helmet'){
    ctx.moveTo(-.60,.12);ctx.quadraticCurveTo(-.63,-.62,-.02,-.61);ctx.quadraticCurveTo(.62,-.61,.60,.12);
    ctx.quadraticCurveTo(0,.25,-.60,.12);ctx.closePath();finish();
    ctx.strokeStyle=rgb(recipe.accent);ctx.lineWidth=.08;ctx.beginPath();ctx.moveTo(-.52,.08);ctx.quadraticCurveTo(0,.20,.52,.08);ctx.stroke();
    ctx.fillStyle='#252b2c';for(const x of [-.29,.02,.30]){ctx.beginPath();ctx.ellipse(x,-.30,.075,.12,-.2,0,Math.PI*2);ctx.fill();}
  }else if(recipe.kind==='trilby'){
    ctx.moveTo(-.46,.07);ctx.lineTo(-.42,-.48);ctx.quadraticCurveTo(-.25,-.70,-.05,-.56);
    ctx.quadraticCurveTo(.20,-.72,.44,-.46);ctx.lineTo(.48,.07);ctx.closePath();finish();
    ctx.strokeStyle=rgb(recipe.accent);ctx.lineWidth=.14;ctx.beginPath();ctx.moveTo(-.43,-.035);ctx.quadraticCurveTo(0,.05,.43,-.035);ctx.stroke();
    ctx.fillStyle=rgb(recipe.body);ctx.strokeStyle='#19222b';ctx.lineWidth=.045;ctx.beginPath();
    ctx.moveTo(-.85,.10);ctx.quadraticCurveTo(0,.03,.85,.10);ctx.quadraticCurveTo(.66,.35,0,.32);ctx.quadraticCurveTo(-.66,.35,-.85,.10);ctx.closePath();finish();
  }else{
    ctx.moveTo(-.55,-.01);ctx.quadraticCurveTo(-.59,-.61,0,-.61);ctx.quadraticCurveTo(.59,-.61,.55,-.01);
    ctx.lineTo(.69,.13);ctx.quadraticCurveTo(0,.23,-.69,.13);ctx.closePath();finish();
    ctx.strokeStyle=rgb(recipe.accent);ctx.lineWidth=.09;ctx.beginPath();ctx.moveTo(-.53,.015);ctx.quadraticCurveTo(0,.11,.53,.015);ctx.stroke();
  }
  const family=level>1?levelArtFamily(recipe.id):undefined;
  if(isUpperLevelFamily(family)){drawUpperHeadwearFinish(ctx,family,level,recipe.kind);}
  else if(family&&isLowerMidFamily(family)){drawLowerMidHeadwear(ctx,family,level);}
  else if(family){
    const metro=family==='metro',chef=family==='pizza-maestro',glacier=family==='glacier';
    const trim=metro?'#ec702e':chef?'#af743f':glacier?'#badcf1':'#7cb6ed';
    ctx.strokeStyle=trim;ctx.lineWidth=.065;ctx.beginPath();
    const y=metro?.105:chef?.015:.075;
    ctx.moveTo(-.40,y);ctx.lineTo(-.15,y-.07);ctx.lineTo(.15,y+.025);ctx.lineTo(.40,y-.045);ctx.stroke();
    if(level>=3){ctx.strokeStyle=chef?'#e9c89a':glacier?'#b89fef':'#c2d6e4';ctx.lineWidth=.04;ctx.beginPath();ctx.moveTo(-.40,y+.075);ctx.quadraticCurveTo(0,y+.16,.40,y+.075);ctx.stroke();}
    if(level>=4){ctx.strokeStyle=chef?'#d49a60':'#edf4e9';ctx.lineWidth=.035;ctx.beginPath();ctx.moveTo(-.29,y-.055);ctx.lineTo(.29,y-.055);ctx.stroke();}
    if(level===5){ctx.fillStyle=trim;ctx.beginPath();ctx.moveTo(0,y-.07);ctx.lineTo(.09,y+.02);ctx.lineTo(0,y+.10);ctx.lineTo(-.09,y+.02);ctx.closePath();ctx.fill();}
  }else if((import.meta.env.DEV||(typeof __PADEL_ALPHA_ART_LOCAL__!=='undefined'&&__PADEL_ALPHA_ART_LOCAL__===true))&&level>1&&(recipe.kind==='band'||recipe.kind==='outdoor-helmet')){
    const iron=recipe.kind==='outdoor-helmet';
    ctx.strokeStyle=iron?(level===5?'#e9bd76':'#cc8d52'):(level===5?'#efe1c0':'#d95146');
    ctx.lineWidth=level>=3?.09:.055;ctx.beginPath();ctx.moveTo(-.43,iron?-.12:.11);ctx.quadraticCurveTo(0,iron?-.015:.18,.43,iron?-.12:.11);ctx.stroke();
    if(level>=4){ctx.strokeStyle='#e8d8b5';ctx.lineWidth=.045;ctx.beginPath();ctx.moveTo(-.35,iron?-.36:.025);ctx.quadraticCurveTo(0,iron?-.27:.08,.35,iron?-.36:.025);ctx.stroke();}
    if(level===5){ctx.fillStyle=iron?'#e9bd76':'#f3e8c8';ctx.fillRect(-.11,iron?-.26:.075,.22,.105);}
  }
  ctx.restore();
}
export function drawCourtHeadwear(ctx:CanvasRenderingContext2D,recipe:HeadwearRecipe,sprite:ProcessedSprite,x:number,y:number,w:number,h:number,level:ArtLevel=1):boolean {
  const anchor=courtHeadBounds(sprite);if(!anchor)return false;
  drawHeadwear(ctx,recipe,anchor,x,y,w,h,courtHeadFacing(sprite),level);return true;
}
