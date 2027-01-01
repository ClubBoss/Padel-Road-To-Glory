import { courtHeadBounds, drawCourtHeadwear, drawHeadwear, headwearTop, staticHeadBounds } from '../heroLook/headwearDraw';
import { equippedHeadwear, useHeadwearHidden, type HeadwearRecipe } from '../heroLook/headwearTest';
import { equipmentAppearance, recolorAppearanceLayer, type EquipmentAppearance } from '../integratedMatch/equipmentAppearance';
import { useEffect, useRef, useState } from 'react';
import { HeroFace, useHeroLook } from '../heroLook/HeroFace';
import { paintedPicture } from '../heroLook/heroArt';
import { courtHeroSprite } from '../heroLook/courtHero';
import { lookId } from '../heroLook/heroLook';
import { courtRole } from '../integratedMatch/racketRoleShape';
import { wornTiers, wornLayerUrls, type WornTiers } from '../integratedMatch/wornEquipment';
import type { ArchiveLoadout } from '../bplus/archive';
import {
  mapNativeArchiveToEquipmentLoadout,
  type JerseyVisualId,
  type OvergripVisualId,
  type RacketVisualId,
  type WristbandVisualId,
} from '../integratedMatch/contract';

const KNOWN_JERSEYS = new Set<string>(['starter', 'backyard', 'club_slate']);
const KNOWN_WRISTS = new Set<string>(['navy', 'amber', 'teal']);
const KNOWN_RACKETS = new Set<string>(['northglass', 'backyard', 'graphite_pro']);
const KNOWN_GRIPS = new Set<string>(['cream', 'coral', 'teal']);

const imageCache = new Map<string, Promise<HTMLImageElement>>();

function loadLayerImage(src: string): Promise<HTMLImageElement> {
  const cached = imageCache.get(src);
  if (cached) return cached;
  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => {
      imageCache.delete(src);
      reject(new Error(`Failed to load layer: ${src}`));
    };
    img.src = src;
  });
  imageCache.set(src, promise);
  return promise;
}

export function resolveShowcaseLayerUrls(equipped?: ArchiveLoadout, enabled?:boolean): {
  readonly urls: readonly string[];
  readonly worn: WornTiers;
  readonly appearance: EquipmentAppearance;
  readonly headwear?: HeadwearRecipe;
  readonly jersey: JerseyVisualId;
  readonly wristband: WristbandVisualId;
  readonly racket: RacketVisualId;
  readonly overgrip: OvergripVisualId;
  readonly rawRacket: string;
  readonly rawJersey: string;
  readonly rawOvergrip: string;
  readonly rawWristband: string;
} {
  const loadout = mapNativeArchiveToEquipmentLoadout(equipped);
  const jersey = (KNOWN_JERSEYS.has(loadout.jersey) ? loadout.jersey : 'starter') as JerseyVisualId;
  const wristband = (KNOWN_WRISTS.has(loadout.wristband) ? loadout.wristband : 'navy') as WristbandVisualId;
  const racket = (KNOWN_RACKETS.has(loadout.racket) ? loadout.racket : 'northglass') as RacketVisualId;
  const overgrip = (KNOWN_GRIPS.has(loadout.overgrip) ? loadout.overgrip : 'cream') as OvergripVisualId;

  const worn=wornTiers(loadout,enabled);
  const urls: string[] = ['/assets/wave-x3/alex/alex-showcase-base.webp',...wornLayerUrls('showcase',worn)];
  if (worn.jersey) urls.push(`/assets/career-art/worn/alex-showcase-jersey-${worn.jersey}.webp`);
  else if (jersey !== 'starter') urls.push(`/assets/wave-x3/alex/alex-showcase-jersey-${jersey}.webp`);
  if (wristband !== 'navy') urls.push(`/assets/wave-x3/alex/alex-showcase-wrist-${wristband}.webp`);
  if (racket !== 'northglass') urls.push(`/assets/wave-x3/alex/alex-showcase-racket-${racket}.webp`);
  if (overgrip !== 'cream') urls.push(`/assets/wave-x3/alex/alex-showcase-grip-${overgrip}.webp`);
  // The base has a transparent cutout even with the stock racket and grip.
  urls.push('/assets/wave-x3/alex/alex-showcase-hand-front.webp');

  return {
    urls,
    worn,
    appearance:equipmentAppearance(loadout),
    headwear:equippedHeadwear(equipped?.wristband),
    jersey,
    wristband,
    racket,
    overgrip,
    rawRacket: loadout.rawNative?.racket ?? 'starter:racket',
    rawJersey: loadout.rawNative?.jersey ?? 'starter:jersey',
    rawOvergrip: loadout.rawNative?.overgrip ?? 'starter:overgrip',
    rawWristband: loadout.rawNative?.wristband ?? 'starter:wristband',
  };
}

export function resolveHomeLayerUrls(equipped?: ArchiveLoadout, enabled?:boolean): {
  readonly urls: readonly string[];
  readonly worn: WornTiers;
  readonly appearance: EquipmentAppearance;
  readonly headwear?: HeadwearRecipe;
  readonly jersey: JerseyVisualId;
  readonly wristband: WristbandVisualId;
  readonly racket: RacketVisualId;
  readonly overgrip: OvergripVisualId;
} {
  const loadout = mapNativeArchiveToEquipmentLoadout(equipped);
  const jersey = (KNOWN_JERSEYS.has(loadout.jersey) ? loadout.jersey : 'starter') as JerseyVisualId;
  const wristband = (KNOWN_WRISTS.has(loadout.wristband) ? loadout.wristband : 'navy') as WristbandVisualId;
  const racket = (KNOWN_RACKETS.has(loadout.racket) ? loadout.racket : 'northglass') as RacketVisualId;
  const overgrip = (KNOWN_GRIPS.has(loadout.overgrip) ? loadout.overgrip : 'cream') as OvergripVisualId;

  const worn=wornTiers(loadout,enabled);
  const urls: string[] = ['/assets/wave-x3/alex/alex-home-base.webp',...wornLayerUrls('home',worn)];
  if (worn.jersey) urls.push(`/assets/career-art/worn/alex-home-jersey-${worn.jersey}.webp`);
  else if (jersey !== 'starter') urls.push(`/assets/wave-x3/alex/alex-home-jersey-${jersey}.webp`);
  if (wristband !== 'navy') urls.push(`/assets/wave-x3/alex/alex-home-wrist-${wristband}.webp`);

  return {
    urls,
    worn,
    appearance:equipmentAppearance(loadout),
    headwear:equippedHeadwear(equipped?.wristband),
    jersey,
    wristband,
    racket,
    overgrip,
  };
}

/** The high-resolution showcase has the original face irreversibly baked
 * over Alex's torso. Do not erase it or paint a different face over the body.
 * Exact role models in the equipment doll use the original registered court
 * ready pose instead. Both roles share that pose, hand socket and wearable kit. */
export function showcaseRoleModel(equipped:ArchiveLoadout|undefined,pose:'showcase'|'home',testId:string) {
  const id=equipped?.racket;
  return testId==='wx-hero-athlete' && pose==='showcase' && id && courtRole(id)?id:undefined;
}

function RoleShowcaseHero({equipped,className,testId,onRenderedWorn}:{
  equipped:ArchiveLoadout;className:string;testId:string;
  onRenderedWorn?:(tiers:WornTiers)=>void;
}) {
  const [ready,setReady]=useState(false), [failed,setFailed]=useState(false);
  const canvas=useRef<HTMLCanvasElement>(null);
  const onRendered=useRef(onRenderedWorn);onRendered.current=onRenderedWorn;
  const look=useHeroLook(),lookKey=lookId(look),hidden=useHeadwearHidden();
  const headwear=hidden?undefined:equippedHeadwear(equipped.wristband);
  useEffect(()=>{
    let active=true;
    const kit=mapNativeArchiveToEquipmentLoadout(equipped);
    // Only exact loaded props can appear. No legacy generic graphite face.
    void import('../integratedMatch/spriteAtlas').then(async m=>{
      const pack=await m.loadPadelSpritePack(kit);
      if(!active || !canvas.current)return;
      if(pack.modelRacketArt?.model!==equipped.racket || pack.modelRacketArt?.grip!==kit.overgrip)
        throw Error('Exact role prop unavailable');
      const expected=wornTiers(kit);
      if(expected.shorts!==pack.worn?.shorts || expected.shoes!==pack.worn?.shoes)
        throw Error('Worn role preview unavailable');
      const {bank}=m.resolveIdentityActionBank(pack,'alex','near',kit.jersey,kit.wristband);
      const plain=bank.ready.frames[0]!,body=courtHeroSprite(plain,plain,look);
      const prop=m.resolveRacketSet(pack,kit.racket,kit.overgrip,kit.rawNative?.racket)[body.racketOrientation];
      const cv=canvas.current,ctx=cv.getContext('2d');
      if(!ctx)throw Error('No preview canvas');
      // Keep the body and racket in one immutable ready pose. Their existing
      // anchor and angle stay fixed; calculate a shared scale to avoid crop.
      const cvW=cv.width,cvH=cv.height;
      const pivotX=body.handX-body.anchorX,pivotY=body.handY-body.anchorY;
      const k=body.height*.39/prop.height,cos=Math.cos(body.racketAngle),sin=Math.sin(body.racketAngle);
      const xs=[-body.anchorX,body.width-body.anchorX],ys=[-body.anchorY,body.height-body.anchorY];
      for(const x of [-prop.anchorX,prop.width-prop.anchorX])for(const y of [-prop.anchorY,prop.height-prop.anchorY]){
        xs.push(pivotX+k*(cos*x-sin*y)); ys.push(pivotY+k*(sin*x+cos*y));
      }
      const anchor=headwear&&courtHeadBounds(plain);
      if(headwear&&anchor)ys.push(headwearTop(headwear,anchor,body.width,body.height)-body.anchorY);
      const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
      const scale=Math.min((cvW-20)/(right-left),(cvH-20)/(bottom-top));
      const x=(cvW-(right-left)*scale)/2-left*scale,y=cvH-10-bottom*scale;
      const drawBody=()=>{
        const bx=x-body.anchorX*scale,by=y-body.anchorY*scale,bw=body.width*scale,bh=body.height*scale;
        ctx.drawImage(body.canvas,bx,by,bw,bh);
        if(headwear&&drawCourtHeadwear(ctx,headwear,plain,bx,by,bw,bh))cv.dataset.headwearId=headwear.id;
        else delete cv.dataset.headwearId;
      };
      const drawProp=()=>{
        ctx.save();ctx.translate(x+pivotX*scale,y+pivotY*scale);ctx.rotate(body.racketAngle);
        ctx.drawImage(prop.canvas,-prop.anchorX*scale*k,-prop.anchorY*scale*k,prop.width*scale*k,prop.height*scale*k);ctx.restore();
      };
      ctx.clearRect(0,0,cvW,cvH);ctx.imageSmoothingEnabled=false;
      if(body.racketBehind){drawProp();drawBody();}else{drawBody();drawProp();}
      setReady(true);onRendered.current?.(pack.worn??{});
    }).catch(()=>{if(active)setFailed(true);});
    return ()=>{active=false;};
    // The caller keys this component by the whole exact equipped kit.
  },[equipped,lookKey,headwear]);
  const kit=mapNativeArchiveToEquipmentLoadout(equipped),worn=wornTiers(kit);
  if(failed)return <HeroFace alt="Alex" data-testid={testId} data-fallback="portrait" className={className}/>;
  return <canvas ref={canvas} width={240} height={380} className={className} data-testid={testId}
    data-pose="court-ready" data-racket={kit.racket} data-role-racket={ready?equipped.racket:undefined}
    data-jersey={kit.jersey} data-overgrip={kit.overgrip} data-wristband={kit.wristband}
    data-shorts-tier={ready?worn.shorts:undefined} data-shoes-tier={ready?worn.shoes:undefined}
    aria-label="Alex" />;
}

/** Keep the premium front portrait as the default. Tap the paper doll to
 * inspect the exact equipped kit on the original court pose; there is no
 * inventory action or hidden gear change. The visible label and focusable
 * button expose both views without another panel or additional screen height. */
function RoleHeroToggle({equipped,className,testId,onRenderedWorn}:{
  equipped:ArchiveLoadout;className:string;testId:string;
  onRenderedWorn?:(tiers:WornTiers)=>void;
}) {
  const [court,setCourt]=useState(false);
  const ru=typeof location!=='undefined'&&new URLSearchParams(location.search).get('lang')==='ru';
  const spec=resolveShowcaseLayerUrls(equipped);
  const urlsKey=spec.urls.join('|');
  return <button type="button" data-testid="wx-hero-view-toggle" aria-pressed={court}
    aria-label={court?(ru?'Показать портрет':'Show portrait'):(ru?'Посмотреть экипировку на корте':'Court view: your equipment on court')}
    onClick={()=>setCourt(v=>!v)} style={{padding:0,border:0,background:'transparent',display:'block',position:'relative',minWidth:44,minHeight:44,height:'100%',maxWidth:'100%'}}>
    {court?<RoleShowcaseHero {...{equipped,className,testId,onRenderedWorn}} />:
      <HeroLayers key={urlsKey+JSON.stringify(spec.appearance)} {...{spec,pose:'showcase',urlsKey,className,testId,onRenderedWorn}} />}
    <span aria-hidden="true" style={{position:'absolute',bottom:1,left:'50%',transform:'translateX(-50%)',whiteSpace:'nowrap',
      background:'#14242e',color:'#f4e6c9',borderRadius:5,padding:'3px 5px',fontSize:10,lineHeight:'13px'}}>
      {court?(ru?'Портрет':'Portrait'):(ru?'На корте':'Court view')} ↗
    </span>
  </button>
}

/**
 * Isolated Wave X.3 modular Alex compositor.
 * Replaces pixel-threshold recoloring and rotated racket overlay with pixel-locked
 * WebP layers and front-hand grip occlusion while keeping WaveXAthleteHero untouched for PR99/PR100.
 */
export function WaveX3AthleteHero({
  equipped,
  pose = 'showcase',
  className = '',
  testId = 'wx-hero-athlete',
  onRenderedWorn,
  asleep = false,
}: {
  equipped?: ArchiveLoadout;
  /** The home pose with closed eyes. */
  asleep?: boolean;
  pose?: 'showcase' | 'home';
  className?: string;
  testId?: string;
  onRenderedWorn?: (tiers:WornTiers)=>void;
}) {
  const model=showcaseRoleModel(equipped,pose,testId);
  if(model && equipped)return <RoleHeroToggle key={JSON.stringify(equipped)} {...{equipped,className,testId,onRenderedWorn}} />;
  const spec = pose === 'showcase' ? resolveShowcaseLayerUrls(equipped) : resolveHomeLayerUrls(equipped);
  const urlsKey = (asleep && pose === 'home' ? ['/assets/wave-x3/alex/alex-home-asleep.webp', ...spec.urls.slice(1)] : spec.urls).join('|');
  // A kit change must retire the old canvas even if the replacement cannot load.
  return <HeroLayers key={urlsKey+JSON.stringify(spec.appearance)} {...{ spec, pose, urlsKey, className, testId, onRenderedWorn }} />;
}

function HeroLayers({ spec, pose, urlsKey, className, testId, onRenderedWorn }: {
  spec: ReturnType<typeof resolveHomeLayerUrls>;
  pose: 'showcase' | 'home';
  urlsKey: string;
  className: string;
  testId: string;
  onRenderedWorn?: (tiers:WornTiers)=>void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [failed, setFailed] = useState(false);
  const onRendered=useRef(onRenderedWorn);onRendered.current=onRenderedWorn;
  const [ready,setReady]=useState(false);
  const look=useHeroLook(),lookKey=lookId(look),appearanceKey=JSON.stringify(spec.appearance);
  const hidden=useHeadwearHidden(),headwear=hidden?undefined:spec.headwear;

  useEffect(() => {
    let cancelled = false;
    void Promise.all(urlsKey.split('|').map(src => paintedPicture(src, look) ?? loadLayerImage(src)))
      .then(images => {
        if (cancelled || !canvasRef.current || images.length === 0) return;
        const base = images[0]!;
        const w = (base instanceof HTMLCanvasElement ? base.width : base.naturalWidth) || (pose === 'showcase' ? 240 : 112);
        const h = (base instanceof HTMLCanvasElement ? base.height : base.naturalHeight) || (pose === 'showcase' ? 600 : 290);
        const canvas = canvasRef.current;
        const head=staticHeadBounds(pose),pad=headwear?Math.max(0,Math.ceil(-headwearTop(headwear,head,w,h)+4)):0;
        canvas.width = w;
        canvas.height = h+pad;
        const ctx = canvas.getContext('2d');
        if (!ctx) { setFailed(true); return; }
        ctx.clearRect(0,0,w,h+pad);
        ctx.imageSmoothingEnabled = false;
        ctx.save();ctx.translate(0,pad);
        const urls=urlsKey.split('|');
        for (const [i,layer] of images.entries()) {
          const url=urls[i]??'',item=url.includes('-jersey-')?spec.appearance.jersey:url.includes('-shorts-')?spec.appearance.shorts:
            url.includes('-shoes-')?spec.appearance.shoes:url.includes('-wrist-')?spec.appearance.wristband:url.includes('-grip-')?spec.appearance.overgrip:undefined;
          if(!item){ctx.drawImage(layer,0,0,w,h);continue;}
          const prepared=document.createElement('canvas');prepared.width=w;prepared.height=h;
          const pixels=prepared.getContext('2d',{willReadFrequently:true});
          if(!pixels){ctx.drawImage(layer,0,0,w,h);continue;}
          pixels.drawImage(layer,0,0,w,h);const frame=pixels.getImageData(0,0,w,h);
          recolorAppearanceLayer(frame.data,item,url.includes('-shoes-'));pixels.putImageData(frame,0,0);
          ctx.drawImage(prepared,0,0,w,h);
        }
        if(headwear){drawHeadwear(ctx,headwear,head,0,0,w,h);canvas.dataset.headwearId=headwear.id;}
        else delete canvas.dataset.headwearId;
        ctx.restore();
        setReady(true);onRendered.current?.(spec.worn);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
    };
    // Exact serialized recipe is stable across renders.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pose, urlsKey, lookKey, appearanceKey, headwear]);

  if (failed) return (
    <HeroFace alt="Alex" data-testid={testId} data-fallback="portrait"
      style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
  );

  return (
    <canvas
      ref={canvasRef}
      width={pose === 'showcase' ? 240 : 112}
      height={pose === 'showcase' ? 600 : 290}
      className={className}
      data-testid={testId}
      data-pose={pose}
      data-racket={spec.racket}
      data-jersey={spec.jersey}
      data-shorts-tier={ready?spec.worn.shorts:undefined}
      data-shoes-tier={ready?spec.worn.shoes:undefined}
      data-overgrip={spec.overgrip}
      data-wristband={spec.wristband}
      aria-label="Alex"
    />
  );
}
