import {expect,it} from 'vitest';
import {poseDetailCrop,type PoseDetailGeometry} from './gearPoseDetail';
import type {ArchiveSlot} from '../bplus/archive';

const g:PoseDetailGeometry={body:{x:68,y:50,w:150,h:205},head:{x:117,y:58,w:31,h:28},racket:{x:0,y:0,w:90,h:140,anchorX:45,anchorY:125,scale:.52,angle:.72,hand:{x:206,y:138},sweetX:0,sweetY:-90}};
it('magnifies a region of the same pose in every exact equipment slot, smaller than the whole outfit',()=>{
 for(const slot of ['racket','shoes','jersey','shorts','overgrip','wristband'] as ArchiveSlot[]){
  const r=poseDetailCrop(slot,g,300);
  expect(r.size).toBeGreaterThanOrEqual(51);expect(r.size).toBeLessThan(210);
  expect(r.x).toBeGreaterThanOrEqual(0);expect(r.y).toBeGreaterThanOrEqual(0);
  expect(r.x+r.size).toBeLessThanOrEqual(300);expect(r.y+r.size).toBeLessThanOrEqual(300);
 }
 expect(poseDetailCrop('overgrip',g,300).size).toBeLessThan(poseDetailCrop('racket',g,300).size);
 expect(poseDetailCrop('shoes',g,300).y).toBeGreaterThan(poseDetailCrop('shorts',g,300).y);
 expect(poseDetailCrop('wristband',g,300).y).toBeLessThan(poseDetailCrop('jersey',g,300).y);
});
it('includes the actual grip pivot and upper headwear space without crossing the source canvas',()=>{
 for(const angle of [-2,-.72,0,.72,2]){
  const a={...g,racket:{...g.racket,angle,hand:{x:12,y:20}}};
  for(const slot of ['racket','overgrip'] as const){
   const r=poseDetailCrop(slot,a,300);
   expect(r.x).toBeLessThanOrEqual(a.racket.hand.x);expect(r.y).toBeLessThanOrEqual(a.racket.hand.y);
   expect(r.x+r.size).toBeGreaterThanOrEqual(a.racket.hand.x);expect(r.y+r.size).toBeGreaterThanOrEqual(a.racket.hand.y);
  }
 }
 const r=poseDetailCrop('wristband',{...g,head:{x:100,y:12,w:34,h:29}},300);
 expect(r.y).toBe(0);expect(r.x+r.size).toBeGreaterThan(134);
});
