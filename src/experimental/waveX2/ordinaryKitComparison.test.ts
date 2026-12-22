import { expect,it } from 'vitest';
import { ARCHIVE_MODELS, archiveBonus, archiveModel, freshArchive, type ArchiveCase, type ArchiveLoadout } from '../bplus/archive';
import { describeAlphaOutfitStyles } from '../bplus/alphaOutfits';
import { masteryChest,masteryLoadoutBonus } from '../bplus/equipmentMastery';
import { outfitStyleLiveBonus } from '../liveSettlement/deltaAdapter';
import { createArchiveCareer } from '../v10g/sportFirst';
import { compareToEquipped, ordinaryKitBonus } from './gearCompare';
import { applyKitFitting,createKitFitting,kitFittingPreview } from './kitFitting';

it('shows the actual ordinary Live equipment consequence of breaking or completing owned clothing style, including real receipt-derived Merge',()=>{
  const catalog={owned:ARCHIVE_MODELS.filter(m=>m.tier===1).map(m=>m.id),equipped:{}};
  const style=describeAlphaOutfitStyles(catalog).find(x=>x.tier===1&&x.id==='movement')!;
  const other=describeAlphaOutfitStyles(catalog).find(x=>x.tier===1&&x.id==='precision')!;
  const worn={...Object.fromEntries(style.pieces.map(p=>[p.slot,p.id])),racket:'1:racket:common',overgrip:'1:overgrip:common'} as ArchiveLoadout;
  const piece=other.pieces.find(p=>worn[p.slot]!==p.id)!;
  const duplicate=worn[piece.slot]!;
  const cases:ArchiveCase[]=[{tier:1,seq:1,kind:'sport',draws:[{id:duplicate,duplicate:true}],cashCents:25,ppHalf:-24,masteryChest:masteryChest(1,false,99)}];
  const archive={...freshArchive('sport-stable'),equipmentMastery:1 as const,outfitStyles:1 as const,outfitPacing:2 as const,owned:[...Object.values(worn),piece.id],equipped:worn,cases};
  const state={...createArchiveCareer(1000,'sport-stable'),archive};
  const original=JSON.stringify(state);
  const next={...worn,[piece.slot]:piece.id};
  const fit=createKitFitting(state,{[piece.slot]:piece.id})!;
  const projection=kitFittingPreview(state,fit)!;
  for(const [kit,actual] of [[worn,projection.ordinary!.before],[next,projection.ordinary!.projected]] as const){
    const b=archiveBonus(kit),m=masteryLoadoutBonus(archive,kit,id=>archiveModel(id).bonus),o=outfitStyleLiveBonus(archive,kit);
    expect(actual).toEqual({power:(Math.round(b.power*100)+m.power)/100,agility:(Math.round(b.agility*100)+m.agility+Math.round(o.agility*100))/100,control:(Math.round(b.control*100)+m.control+Math.round(o.control*100))/100});
  }
  expect(outfitStyleLiveBonus(archive,worn)).not.toEqual(outfitStyleLiveBonus(archive,next));
  const c=compareToEquipped(worn,piece.id,archive);
  expect(c.deltas.agility).toBeCloseTo(projection.ordinary!.projected.agility-projection.ordinary!.before.agility);
  expect(JSON.stringify(state)).toBe(original);
  const applied=applyKitFitting(state,fit);
  expect(applied.archive?.equipped).toEqual(next);
  expect(ordinaryKitBonus(applied.archive,next)).toEqual(projection.ordinary!.projected);
  expect(applied.archive?.cases).toEqual(cases);
});
