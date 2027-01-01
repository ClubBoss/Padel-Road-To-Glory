import { equippedHeadwear } from '../heroLook/headwearTest';
import { rarityPoolModel, type RarityPoolId } from '../bplus/rarityPool';
import { rarityItemArt } from '../waveX2/rarityItemArt';
import { catalogArtTestEntry } from '../waveX2/catalogArtTest';
import type { EquipmentLoadout, EquipmentChannel } from './contract';

export type ArtRgb = readonly [number,number,number];
export interface ItemAppearance {
  readonly id: RarityPoolId;
  readonly art: string;
  readonly body: ArtRgb;
  readonly accent: ArtRgb;
}
export type EquipmentAppearance = Partial<Record<EquipmentChannel,ItemAppearance>>;

// Presentation only: palette families of the actual currently selected artwork.
// Future collection art can change these recipes without changing the item ID.
const numbered: Readonly<Record<string,{body:ArtRgb;accent:ArtRgb}>> = {
  '1':{body:[86,148,72],accent:[229,215,155]},
  '2':{body:[63,130,190],accent:[221,213,169]},
  '3':{body:[190,82,53],accent:[231,209,157]},
  '4':{body:[205,155,54],accent:[241,221,157]},
};
const racketRole: Readonly<Record<string,{body:ArtRgb;accent:ArtRgb}>> = {
  drive:{body:[69,58,60],accent:[210,67,57]},
  precision:{body:[47,65,93],accent:[71,145,222]},
  allround:{body:[54,72,65],accent:[76,174,110]},
};

export function itemAppearance(id:string|undefined,slot:EquipmentChannel):ItemAppearance|undefined {
  const model=id&&rarityPoolModel(id);
  if(!model||model.slot!==slot||equippedHeadwear(model.id))return;
  const preview=catalogArtTestEntry(model.id);
  if(preview)return {id:model.id, art:preview.path, body:preview.body, accent:preview.accent};
  const art=rarityItemArt(model.id);
  let swatch:{body:ArtRgb;accent:ArtRgb}|undefined;
  if(slot==='racket'&&art.includes('/rarity-gear/'))swatch=racketRole[model.role];
  else if(art.includes('/rarity-gear/ultra/'))swatch={body:[53,62,66],accent:[109,181,176]};
  else if(art.includes('/rarity-gear/legendary/'))swatch={body:[48,62,88],accent:[225,219,189]};
  else swatch=numbered[/\/gear\/([1-4])-/.exec(art)?.[1]??''];
  return swatch?{id:model.id,art,...swatch}:undefined;
}
export function equipmentAppearance(kit?:Pick<EquipmentLoadout,'rawNative'>):EquipmentAppearance {
  const result:EquipmentAppearance={};
  for(const slot of ['racket','shoes','jersey','shorts','overgrip','wristband'] as const){
    const recipe=itemAppearance(kit?.rawNative?.[slot],slot);
    if(recipe)result[slot]=recipe;
  }
  return result;
}

/** Transparent static garment layers already exclude skin, hand and hair.
 * Preserve alpha/shading, rather than paint over the assembled character. */
export function recolorAppearanceLayer(data:Uint8ClampedArray,item:ItemAppearance,shoe=false) {
  for(let i=0;i<data.length;i+=4){
    if(!data[i+3])continue;
    const r=data[i]!,g=data[i+1]!,b=data[i+2]!;
    const isAccent=shoe&&g>r+7&&g>b+7;
    const rgb=isAccent?item.accent:item.body;
    const gain=Math.max(.28,Math.min(1.34,(.299*r+.587*g+.114*b)/(shoe&&!isAccent?195:115)));
    for(let c=0;c<3;c++)data[i+c]=Math.round(Math.min(255,rgb[c]!*gain));
  }
}
