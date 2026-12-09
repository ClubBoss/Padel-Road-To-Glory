import {useId} from 'react';
import type {AthleteArt,AthletePose} from '../../../game/assets/livingAthleteArt';
import type {ArtKit,KitColors} from '../../bplus/ArtSlice';

const frames=['ready','rear','step','reset','serve','volley','lob','overhead','glass','swing','idle','celebrate'] as const;
const rows={jersey:1,shorts:2,shoes:3,racket:4,overgrip:5,wristband:6,hair:7,skin:8,cap:9} as const;
type Layer=keyof typeof rows;
type RasterPose=typeof frames[number];
type Identity={skin:string;hair:string;shirt:string;seam:string;shorts:string;shoes:string;hairStyle:'short'|'long'|'cap'};
const sheet='/assets/art-quality/athlete-atlas.png';
const allowed=new Set<AthletePose>(frames);
export const rasterIdentity=(a:AthleteArt)=>a.startsWith('hero')||a==='mateo'||a==='rival_a'||a==='rival_b';
export const rasterPose=(p:AthletePose):RasterPose|undefined=>allowed.has(p)?p as RasterPose:p==='breathe'?'idle':undefined;
function hex(color:string){return [1,3,5].map(i=>Number.parseInt(color.slice(i,i+2),16)/255);}
function tones(color:string,accent:string|undefined,index:number){
 const base=hex(color)[index]!,hi=accent?hex(accent)[index]!:base;
 // Keep the authored raster shading; only the brightest pixels carry rarity accents.
 return [0,base*.23,base*.53,base*.84,Math.min(1,base*.66+hi*.34)].join(' ');
}
export function RasterAthlete({athlete,pose,scale,flip,className,identity,kitColors,artLoadout,motionRig=false,motionFrame=0,motionSource}:{
 athlete:AthleteArt;pose:RasterPose;scale:number;flip:boolean;className?:string;identity:Identity;kitColors?:KitColors;artLoadout?:ArtKit['artLoadout'];motionRig?:boolean;motionFrame?:number;motionSource?:'blender';
}){
 const blender=motionRig&&(motionSource==='blender'||typeof window!=='undefined'&&new URLSearchParams(window.location.search).get('sportfirst')==='bplus-sport-blender-motion');
 const unique=useId().replace(/[^a-zA-Z0-9_-]/g,'');
 const col=motionRig?Math.max(0,Math.min(24,Math.round(motionFrame))):frames.indexOf(pose),hero=athlete.startsWith('hero');
 const layers:{name:Layer;color:string;accent?:string}[]=[];
 if(hero){
  if(artLoadout?.jersey&&kitColors)layers.push({name:'jersey',color:kitColors.shirt,accent:kitColors.seam});
  if(artLoadout?.shorts&&kitColors?.shorts)layers.push({name:'shorts',color:kitColors.shorts,accent:kitColors.shortsTrim});
  if(artLoadout?.shoes&&kitColors)layers.push({name:'shoes',color:kitColors.shoes,accent:kitColors.shoeTrim});
  if(artLoadout?.racket&&kitColors?.rim)layers.push({name:'racket',color:kitColors.rim,accent:kitColors.rimHighlight});
  if(artLoadout?.overgrip&&kitColors)layers.push({name:'overgrip',color:kitColors.grip,accent:kitColors.gripTrim});
  if(artLoadout?.wristband&&kitColors?.wrist)layers.push({name:'wristband',color:kitColors.wrist,accent:kitColors.wristTrim});
 }else{
  layers.push({name:'jersey',color:identity.shirt,accent:identity.seam},{name:'shorts',color:identity.shorts},{name:'shoes',color:identity.shoes},{name:'skin',color:identity.skin},{name:'hair',color:identity.hair});
  if(identity.hairStyle==='cap')layers.push({name:'cap',color:identity.seam,accent:identity.shirt});
 }
 const crop=(row:number,filter?:string)=>(
  <svg key={row} data-rig-row={motionRig?row:undefined} x="-32" y="-59" width="64" height="64" viewBox={col*128+' '+row*128+' 128 128'} overflow="hidden">
   <image href={motionRig?blender?'/assets/motion-rig/blender-smash-atlas.png':'/assets/motion-rig/smash-atlas.png':sheet} width={motionRig?3200:1536} height="1280" filter={filter} preserveAspectRatio="none"/>
  </svg>
 );
 return <g transform={'scale('+(flip?-scale:scale)+' '+scale+')'} className={className} aria-hidden="true"
  data-rig-source={motionRig?(blender?'blender':'cutout'):undefined} data-rig-frame={motionRig?col:undefined} data-raster-athlete={athlete} data-masterclass-athlete={athlete} data-masterclass-pose={pose} data-art-loadout={artLoadout?JSON.stringify(artLoadout):undefined}
  data-raster-layers={layers.map(x=>x.name).join(',')}>
  <defs>{layers.map(({name,color,accent})=><filter key={name} id={unique+'-'+name} filterUnits="userSpaceOnUse" data-rig-filter={motionRig?name:undefined} x={col*128} y={rows[name]*128} width="128" height="128" colorInterpolationFilters="sRGB"><feComponentTransfer>
   <feFuncR type="table" tableValues={tones(color,accent,0)}/><feFuncG type="table" tableValues={tones(color,accent,1)}/><feFuncB type="table" tableValues={tones(color,accent,2)}/>
  </feComponentTransfer></filter>)}</defs>
  {crop(0)}{layers.map(({name})=>crop(rows[name],'url(#'+unique+'-'+name+')'))}
 </g>;
}
