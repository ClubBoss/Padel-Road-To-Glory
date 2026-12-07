import { isFrame, type FrameId, type PoolId } from './catalog';
import type { EquipmentCase } from './rewards';

// Stable append-only dictionaries. Preserve explicit outcomes; never infer receipt points.
const pools=['club-1','circuit-1','title-1'] as const satisfies readonly PoolId[];
const frames=['borrowed','sparrow','club-touch','club-drive','club-blend','placement','overhead','kingfisher'] as const satisfies readonly FrameId[];
export type PackedCase = [string | number,number,number | null,number | null,number | null,number | null];
export function packCases(cases: readonly EquipmentCase[]): PackedCase[] {
  return cases.map(c=>[c.id.startsWith('pp:')?Number(c.id.slice(3)):c.id,pools.indexOf(c.pool),
    c.seq??null,c.target===undefined?null:frames.indexOf(c.target),
    c.receipt===undefined?null:frames.indexOf(c.receipt.item),c.receipt?.points??null]);
}
export function unpackCases(raw: unknown, limit: number): EquipmentCase[] | null {
  if (!Array.isArray(raw)||raw.length>limit) return null;
  const result:EquipmentCase[]=[];
  for(const row of raw){
    if(!Array.isArray(row)||row.length!==6)return null;
    const [id,pool,seq,target,item,points]=row;
    const count=(n:unknown):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0;
    if (!(typeof id==='string'&&!id.startsWith('pp:')||count(id)&&id>0) ||
        !count(pool)||!pools[pool]||!(seq===null||count(seq)&&seq>0)||
        !(target===null||count(target)&&isFrame(frames[target]))||
        !(item===null||count(item)&&isFrame(frames[item]))||
        !(points===null||count(points))||(item===null)!==(points===null))return null;
    result.push({id:typeof id==='number'?'pp:'+id:id,pool:pools[pool]!,
      ...(seq===null?{}:{seq}),...(target===null?{}:{target:frames[target]!}),
      ...(item===null?{}:{receipt:{item:frames[item]!,points}})});
  }
  return result;
}
