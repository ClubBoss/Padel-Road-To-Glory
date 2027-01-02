import { useEffect, useMemo, useRef, useState } from 'react';
import { rarityPoolModel } from '../bplus/rarityPool';
import type { ArchiveLoadout, ModelId } from '../bplus/archive';
import { equippedVisualLevel, type FrozenArtPiece } from './gearLevelArtTest';
import { mapNativeArchiveToEquipmentLoadout } from '../integratedMatch/contract';
import { loadPadelSpritePack, resolveIdentityActionBank, resolveRacketSet, type ProcessedSprite } from '../integratedMatch/spriteAtlas';
import { heldBank } from '../integratedMatch/grips';
import { getCastTintedSprite, heroKitTint } from '../integratedMatch/castIdentity';
import { courtHeroSprite } from '../heroLook/courtHero';
import { courtHeadBounds, drawCourtHeadwear } from '../heroLook/headwearDraw';
import { poseDetailCrop } from './gearPoseDetail';
import { equippedHeadwear, useHeadwearHidden } from '../heroLook/headwearTest';
import { useHeroLook } from '../heroLook/HeroFace';
import type { AthleteKitColor } from './athleteDisplayName';

/** Preview one exact model in its own slot. Nothing in this module writes a career or raises a claim. */
export function previewKit(current: ArchiveLoadout, selected: ModelId): ArchiveLoadout {
  const model=rarityPoolModel(selected);
  return model?{...current,[model.slot]:model.id}:{...current};
}

/** Enlarged static native ready pose: same dressed sprite bank, calibrated hand
 * and foot anchors, face, held prop, headwear and hand layering as the court.
 * Unlike a match, it has no ball, sporting engine, input, settlement or stats. */
export default function GearCourtPreview({current,selected,kitColor,pieces}:{
 current:ArchiveLoadout;selected:ModelId;kitColor?:AthleteKitColor;pieces?:readonly FrozenArtPiece[];
}){
 const ref=useRef<HTMLCanvasElement>(null),detailRef=useRef<HTMLCanvasElement>(null);
 const slot=rarityPoolModel(selected)?.slot;
 const look=useHeroLook(),hidden=useHeadwearHidden();
 const hiddenDetail=slot==='wristband'&&hidden;
 const [status,setStatus]=useState<'loading'|'ready'|'error'>('loading');
 const pieceKey=JSON.stringify(pieces??[]);
 const equipment=useMemo(()=>mapNativeArchiveToEquipmentLoadout(previewKit(current,selected),JSON.parse(pieceKey) as readonly FrozenArtPiece[]),[current,selected,pieceKey]);
 useEffect(()=>{
  let active=true;setStatus('loading');
  void loadPadelSpritePack(equipment).then(pack=>{
   const canvas=ref.current;
   if(!active||!canvas)return;
   const ctx=canvas.getContext('2d');if(!ctx||!pack.ready)throw new Error('Preview unavailable');
   const w=canvas.width,h=canvas.height;
   ctx.clearRect(0,0,w,h);
   // Court's actual prepared hand geometry; use the same registered outfit and actual held model.
   const sprite=heldBank(resolveIdentityActionBank(pack,'alex','near',equipment.jersey,equipment.wristband).bank,'alex').ready.frames[0]!;
   const racket=resolveRacketSet(pack,equipment.racket,equipment.overgrip,equipment.rawNative?.racket,equipment.rawNative?.overgrip).upright;
   const tint=heroKitTint({id:'alex',isHero:true,heroKitColor:kitColor==='original'?undefined:kitColor});
   const tinted:ProcessedSprite=tint?{...sprite,canvas:getCastTintedSprite(new WeakMap(),sprite,tint)}:sprite;
   const body=courtHeroSprite(sprite,tinted,look);
   const scale=h*.70*sprite.heightScale/sprite.height,sw=sprite.width*scale,sh=sprite.height*scale;
   const x=w*.49-sprite.anchorX*scale,y=h*.89-sprite.anchorY*scale;
   const handX=x+sprite.handX*scale,handY=y+sprite.handY*scale;
   // Ratio from the native Framing C crop; zoom changes display size only.
   const rs=h*.70*(.048/.134)/racket.height;
   const headwear=equippedHeadwear(equipment.rawNative?.wristband);
   const drawBody=()=>{ctx.imageSmoothingEnabled=false;ctx.drawImage(body.canvas,x,y,sw,sh);if(headwear&&!hidden)drawCourtHeadwear(ctx,headwear,sprite,x,y,sw,sh,equippedVisualLevel(equipment,'wristband'));};
   const drawRacket=()=>{ctx.save();ctx.translate(handX,handY);ctx.rotate(sprite.racketAngle);ctx.imageSmoothingEnabled=false;
    ctx.beginPath();ctx.rect(-racket.height*rs,-racket.height*rs*1.2,racket.height*rs*2,racket.height*rs*1.2+Math.max(2,sh*.012));ctx.clip();
    ctx.drawImage(racket.canvas,-racket.anchorX*rs,-racket.anchorY*rs,racket.width*rs,racket.height*rs);ctx.restore();};
   ctx.fillStyle='rgba(8,21,29,.55)';ctx.beginPath();ctx.ellipse(w*.49,h*.90,w*.17,h*.025,0,0,Math.PI*2);ctx.fill();
   if(sprite.racketBehind){drawRacket();drawBody();}
   else{drawBody();drawRacket();ctx.save();ctx.beginPath();ctx.arc(handX,handY,Math.max(2,sh*.022),0,Math.PI*2);ctx.clip();drawBody();ctx.restore();}
   // Derive the magnified view from the composited pixels, including the same
   // real grip occlusion, registered headwear, and frozen level as the full pose.
   const detail=detailRef.current,focus=detail?.getContext('2d');
   if(detail&&focus&&slot){
    focus.clearRect(0,0,detail.width,detail.height);
    if(!hiddenDetail){
     const head=courtHeadBounds(sprite);
     const crop=poseDetailCrop(slot,{body:{x,y,w:sw,h:sh},racket:{x:0,y:0,w:racket.width,h:racket.height,anchorX:racket.anchorX,anchorY:racket.anchorY,scale:rs,angle:sprite.racketAngle,hand:{x:handX,y:handY},sweetX:racket.sweetSpotOffsetX,sweetY:racket.sweetSpotOffsetY},head:head?{x:x+head.x*sw,y:y+head.y*sh,w:head.w*sw,h:head.h*sh}:undefined},w);
     focus.imageSmoothingEnabled=false;focus.drawImage(canvas,crop.x,crop.y,crop.size,crop.size,0,0,detail.width,detail.height);
     detail.dataset.crop=JSON.stringify(crop);
    }else delete detail.dataset.crop;
   }
   setStatus('ready');
  }).catch(()=>{if(active)setStatus('error');});
  return()=>{active=false;};
 },[equipment,look,hidden,kitColor,slot,hiddenDetail]);
 return <div className="rk-court-pose" data-testid="rk-court-preview" data-status={status} data-model={selected} data-loadout={JSON.stringify(equipment.rawNative)} data-levels={JSON.stringify(equipment.visualLevels??{})}>
   <div className="rk-pose-pane"><canvas ref={ref} width={300} height={300} role="img" aria-label="Full native court outfit"/><span>Full outfit</span></div>
   <div className="rk-pose-pane rk-pose-detail" data-headwear-hidden={hiddenDetail||undefined}>
    <canvas ref={detailRef} width={300} height={300} role="img" aria-label="Selected equipment on court, magnified" aria-hidden={hiddenDetail||undefined}/>
    {hiddenDetail?<span>Headwear hidden</span>:<span>Fit detail</span>}
   </div>
   {status!=='ready'&&<small role="status">{status==='loading'?'Loading court appearance…':'Court appearance unavailable'}</small>}
 </div>;
}
