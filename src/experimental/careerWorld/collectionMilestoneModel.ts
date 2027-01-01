import type { ArchiveProgress } from '../bplus/archive';
import { masteryLevel } from '../bplus/equipmentMastery';
import { claimedMasteryCopies } from '../bplus/manualMerge';
import { RARITY_POOL_ORDER, rarityPoolModelsFor } from '../bplus/rarityPool';

/** Recognition only. Counts are distinct *known owned models* and actual
 * manually claimed levels, not unopened finds, stock copies or same-slot series.
 * The caller supplies the existing veiled archive, never a separate saved total. */
export type CollectionTrack = Readonly<{count:number;tiers:readonly number[];earned:readonly number[];next:number|undefined}>;
const track=(count:number,targets:readonly number[]):CollectionTrack=>{
  const tiers=[...new Set(targets)].sort((a,b)=>a-b);
  return {count,tiers,earned:tiers.filter(target=>count>=target),next:tiers.find(target=>count<target)};
};
const rarityTargets=(size:number)=>[1,6,12,size].filter(n=>n>0&&n<=size);
export function collectionMilestones(archive:ArchiveProgress|undefined) {
  if(archive?.rarityPoolV1!==7||archive.manualMergeV1?.version!==1)return;
  const catalogue=rarityPoolModelsFor(archive),known=new Set(archive.owned);
  // In the manual profile this reader uses claims only; earned stock alone
  // cannot create a level milestone. One pass, even for a long-running career.
  const claimed=claimedMasteryCopies(archive),items=catalogue.filter(m=>known.has(m.id)).map(m=>({model:m,level:masteryLevel(claimed.get(m.id)??0)}));
  const rarities=RARITY_POOL_ORDER.map(rarity=>{
    const total=catalogue.filter(m=>m.rarity===rarity).length;
    const category=items.filter(m=>m.model.rarity===rarity),targets=rarityTargets(total);
    return {rarity,total,discovered:track(category.length,targets),maxed:track(category.filter(m=>m.level===5).length,targets)};
  });
  // Existing DEEDS already award aggregate V 1/3/6 milestones; leave them alone.
  // II–IV use at-least semantics so promoting a piece cannot erase recognition.
  const upgrades=([2,3,4] as const).map(level=>({level,track:track(items.filter(m=>m.level>=level).length,[1,3,6,12,18])}));
  return {total:catalogue.length,discovered:items.length,maxed:items.filter(m=>m.level===5).length,rarities,upgrades};
}

/** The release-page wrapper has a synthetic localhost hostname: use actual href. */
export function isLocalCollectionMilestonesUrl(href:string|undefined):boolean {
  if(!href)return false;
  try{
    const url=new URL(href);
    return (url.protocol==='http:'||url.protocol==='https:')&&['localhost','127.0.0.1','[::1]'].includes(url.hostname)&&
      url.pathname==='/'&&url.search==='?lang=en'&&url.hash==='#collectionMilestonesTest=1';
  }catch{return false;}
}
