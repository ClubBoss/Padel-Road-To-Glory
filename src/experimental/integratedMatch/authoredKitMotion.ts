import type { IdentityActionBank, ProcessedSprite } from './spriteAtlas';
import type { JerseyVisualId, WristbandVisualId } from './contract';
import { unifiedAlphaEnabled } from '../athleteMastery9/techniqueMasteryFlag';

export function authoredKitMotionEnabled(path:string,host:string,q:URLSearchParams) {
  return q.getAll('authoredKitMotion1').length===1 && q.get('authoredKitMotion1')==='1' && unifiedAlphaEnabled(path,host,q);
}

// The seven existing owner-supplied Stage 1/2 original poses. Coordinates are in the
// original transparent PNG canvas, not the downscaled court atlas. Only the teal
// garment above its hem and the navy fabric at the right wrist are eligible.
// Shoes, shorts, skin, collar, contrast stripe, left cuff and alpha are preserved.
const masks = {
  overhead_load: [162,157,69,180,90],
  overhead_contact_extended: [189,117,17,143,39],
  overhead_follow: [142,132,95,155,117],
  overhead_land_recover: [155,144,136,164,158],
  serve_drop: [137,84,133,106,156],
  serve_contact_low: [154,126,135,150,157],
  serve_follow: [154,130,54,150,74],
} as const;
export type OriginalPose=keyof typeof masks;
const service=['serve_drop','serve_contact_low','serve_follow'] as const;
const overhead=['overhead_load','overhead_contact_extended','overhead_follow','overhead_land_recover'] as const;

export function tintStrokePixels(p:Uint8ClampedArray,w:number,h:number,rawW:number,rawH:number,pose:OriginalPose,jersey:JerseyVisualId,band:WristbandVisualId){
  const [hem,left,top,right,bottom]=masks[pose];
  const [br,bg,bb]=band==='amber'?[224,138,52]:[42,176,196];
  const [jr,jg,jb]=jersey==='backyard'?[208,98,42]:[78,104,138];
  for(let y=0;y<h;y++){
    const oy=(y+.5)*rawH/h;
    if(oy>Math.max(hem,bottom))break;
    for(let x=0;x<w;x++){
      const i=(y*w+x)*4, r=p[i]!,g=p[i+1]!,b=p[i+2]!;
      if(p[i+3]!<192)continue;
      const ox=(x+.5)*rawW/w;
      if(band!=='navy'&&ox>=left&&ox<=right&&oy>=top&&oy<=bottom&&b>r+8&&b>g+4&&b>42&&r<75&&g<88){
        const n=Math.max(.45, Math.min(1.3,(r+g+b)/192));
        p[i]=Math.round(br!*n);p[i+1]=Math.round(bg!*n);p[i+2]=Math.round(bb!*n);
      } else if(jersey!=='starter' && oy<hem && g>r+14 && b>r+12 && g>52 && r<145){
        const n=Math.max(.22,Math.min(1.25,(.299*r+.587*g+.114*b)/112));
        p[i]=Math.round(jr!*n);p[i+1]=Math.round(jg!*n);p[i+2]=Math.round(jb!*n);
      }
    }
  }
}

/** Composition at bank load, never in RAF: keep the native idle/ready poses, socket,
 * racket, registered contact and stride. Do not substitute a new motion for any rival. */
export function composeAuthoredKitMotion(target:IdentityActionBank,source:IdentityActionBank,paint:(sprite:ProcessedSprite,pose:OriginalPose)=>ProcessedSprite):IdentityActionBank{
  const seq=(key:'serve'|'smash',poses:readonly OriginalPose[])=>{
    const base=target[key], authored=source[key];
    if(base.frames.length!==5||authored.frames.length!==5||base.contactProgress!==authored.contactProgress)return base;
    const frames=base.frames.slice();
    poses.forEach((pose,i)=>frames[i+1]=paint(authored.frames[i+1]!,pose));
    return {...base,frames};
  };
  return {...target,serve:seq('serve',service),smash:seq('smash',overhead)};
}

export function paintAuthoredKitFrame(sprite:ProcessedSprite,pose:OriginalPose,jersey:JerseyVisualId,band:WristbandVisualId):ProcessedSprite{
  const src=sprite.canvas, canvas=document.createElement('canvas');
  canvas.width=src.width;canvas.height=src.height;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('No kit-motion canvas');
  ctx.drawImage(src,0,0);
  const image=ctx.getImageData(0,0,canvas.width,canvas.height);
  tintStrokePixels(image.data,canvas.width,canvas.height,sprite.width,sprite.height,pose,jersey,band);
  ctx.putImageData(image,0,0);
  return {...sprite,canvas};
}
