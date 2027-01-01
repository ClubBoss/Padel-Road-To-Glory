import { equippedHeadwear } from '../heroLook/headwearTest';
import {levelArtPath} from './gearLevelArtTest';
import { ART_TEST_BUILD } from './alphaArtBuild';
import { catalogArtTestEntry } from './catalogArtTest';
import type { ArchiveSlot, ModelId } from '../bplus/archive';
import { rarityPoolModel, type PoolRarity, type RarityPoolId } from '../bplus/rarityPool';

/** Accepted original art only. Canonical IDs are checked against the existing pool;
 * no inferred filenames or runtime network probes. The numbered art remains the
 * fallback for every model whose original art has not been accepted. */
export const RARITY_ART_ROOT='/assets/career-art/rarity-gear/';
export const ACCEPTED_RARITY_ART: Readonly<Partial<Record<RarityPoolId,string>>> = Object.freeze({
  'r:racket:common:drive':'common/racket-drive.webp',
  'r:racket:common:precision':'common/racket-precision.webp',
  'r:racket:common:allround':'common/racket-allround.webp',
  'r:racket:rare:drive':'rare/racket-drive.webp',
  'r:racket:rare:precision':'rare/racket-precision.webp',
  'r:racket:rare:allround':'rare/racket-allround.webp',
  'r:racket:epic:drive':'epic/racket-drive.webp',
  'r:racket:epic:precision':'epic/racket-precision.webp',
  'r:racket:epic:allround':'epic/racket-allround.webp',
  'r:racket:mythic:drive':'mythic/racket-drive.webp',
  'r:racket:mythic:precision':'mythic/racket-precision.webp',
  'r:racket:mythic:allround':'mythic/racket-allround.webp',
  'r:jersey:legendary:focus':'legendary/jersey-focus.webp',
  'r:jersey:legendary:motion':'legendary/jersey-motion.webp',
  'r:racket:legendary:allround':'legendary/racket-allround.webp',
  'r:racket:legendary:drive':'legendary/racket-drive.webp',
  'r:racket:legendary:precision':'legendary/racket-precision.webp',
  'r:shoes:legendary:sprint':'legendary/shoes-sprint.webp',
  'r:shoes:legendary:stability':'legendary/shoes-stability.webp',
  'r:jersey:ultra:focus':'ultra/jersey-focus.webp',
  'r:jersey:ultra:motion':'ultra/jersey-motion.webp',
  'r:jersey:ultra:versatile':'ultra/jersey-versatile.webp',
  'r:overgrip:ultra:firm':'ultra/overgrip-firm.webp',
  'r:overgrip:ultra:hybrid':'ultra/overgrip-hybrid.webp',
  'r:overgrip:ultra:touch':'ultra/overgrip-touch.webp',
  'r:racket:ultra:allround':'ultra/racket-allround.webp',
  'r:racket:ultra:drive':'ultra/racket-drive.webp',
  'r:racket:ultra:precision':'ultra/racket-precision.webp',
  'r:shoes:ultra:sprint':'ultra/shoes-sprint.webp',
  'r:shoes:ultra:stability':'ultra/shoes-stability.webp',
  'r:shoes:ultra:tempo':'ultra/shoes-tempo.webp',
  'r:shorts:ultra:balance':'ultra/shorts-balance.webp',
  'r:shorts:ultra:flex':'ultra/shorts-flex.webp',
  'r:shorts:ultra:stride':'ultra/shorts-stride.webp',
  'r:wristband:ultra:flex':'ultra/wristband-flex.webp',
  'r:wristband:ultra:steady':'ultra/wristband-steady.webp',
  'r:wristband:ultra:swift':'ultra/wristband-swift.webp',
});
const artIndex:Record<PoolRarity,number>={common:1,rare:2,epic:3,mythic:4,legendary:4,ultra:4};
const alt=new Set(['stability','focus','balance','touch','swift']);
export function rarityItemArt(id?:ModelId,slot?:ArchiveSlot){
  const m=id&&rarityPoolModel(id);
  if(!m)return '/assets/career-art/icons/kit-'+slot+'.webp';
  const improved=ART_TEST_BUILD?levelArtPath(m.id,1):undefined;
  if(improved)return improved;
  const headwear=equippedHeadwear(m.id);
  if(headwear)return headwear.art;
  const preview=catalogArtTestEntry(m.id);
  if(preview)return preview.path;
  const accepted=ACCEPTED_RARITY_ART[m.id];
  if(accepted)return RARITY_ART_ROOT+accepted;
  let v=artIndex[m.rarity];
  if(m.slot!=='racket'&&alt.has(m.role))v=v===1?2:v===4?3:v===2?1:4;
  return '/assets/career-art/gear/'+v+'-'+m.slot+(m.slot==='racket'?'-'+(m.role==='allround'?'drive':m.role):'')+'.webp';
}
