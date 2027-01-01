import { Mulberry32Rng } from '../../adapters/rng/prng';
import type { ArchiveCase, ArchiveProgress, ModelId } from './archive';
import { rarityPoolModelsFor, rarityPoolModel, rarityPoolMisses, RARITY_POOL_ORDER } from './rarityPool';
export type BagClass = 'club' | 'pro' | 'champion';
export const BALANCE_BUDGET = [[2,3,5,6,8],[5,6,8,10,12],[9,10,12,14,17],[13,15,17,19,22],[18,20,22,25,28],[24,26,28,30,32]] as const;
export const BALANCE_COPY_THRESHOLDS=[0,1,3,6,11] as const;
export function balanceThresholds(_id: ModelId): readonly number[] { return BALANCE_COPY_THRESHOLDS; }
const BASE={club:[69,18,7,5.5,.45,.05],pro:[64,20,9,6.35,.60,.05],champion:[57,23,12,7.05,.90,.05]} as const;
export function balanceBagOdds(p:Pick<ArchiveProgress,'cases'>,kind:BagClass):readonly number[] {
 const misses=rarityPoolMisses(p),boost=Math.max(0,misses-14);
 const [c,r,e,m,l,u]=BASE[kind];
 return misses===29?[0,0,0,0,99.95,.05]:[c-boost,r,e,m,l+boost,u];
}
export function balanceBag(p:ArchiveProgress,seed:number):{bagClass:BagClass;draws:ArchiveCase['draws']} {
 const ordinal=p.cases.length+1,roll=new Mulberry32Rng(`${seed}:equipment-bag-v1:${ordinal}`).nextInt(0,100);
 const bagClass=roll<70?'club':roll<95?'pro':'champion',count=bagClass==='club'?1:bagClass==='pro'?2:3;
 const owned=new Set(p.owned),draws:ArchiveCase['draws']=[];
 for(let i=0;i<count;i++){
  const rng=new Mulberry32Rng(i===0?`${seed}:six-rarity-v1:${ordinal}`:`${seed}:equipment-bag-extra-v1:${ordinal}:${i}`);
  const odds=i===0?balanceBagOdds(p,bagClass):[75,25,0,0,0,0],n=rng.nextInt(0,10000);let cutoff=0;
  const rarity=RARITY_POOL_ORDER.find((_,j)=>{cutoff+=Math.round(odds[j]!*100);return n<cutoff;})!;
  const pool=rarityPoolModelsFor(p).filter(m=>m.rarity===rarity),natural=pool[rng.nextInt(0,pool.length)]!;
  const missing=pool.filter(m=>![...owned].some(id=>rarityPoolModel(id)?.slot===m.slot));
  const replacement=owned.has(natural.id)&&missing.length?missing[rng.nextInt(0,missing.length)]:undefined,item=replacement??natural;
  draws.push({id:item.id,duplicate:owned.has(item.id),...(replacement?{protection:'slot' as const}:{})});owned.add(item.id);
 }
 return {bagClass,draws};
}
