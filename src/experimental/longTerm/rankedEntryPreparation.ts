export type RankedEntryTier='league'|'open'|'regional'|'national'|'world';
export const rankedEntryLabel=(tier:RankedEntryTier,t:(en:string,ru:string)=>string)=>({
 league:t('World League','Мировая лига'),open:t('Open Cup','Открытый кубок'),regional:t('Regional Cup','Региональный кубок'),
 national:t('National Cup','Национальный кубок'),world:t('World Championship','Мировой чемпионат'),
})[tier];
export const rankedEntryTestId=(tier:RankedEntryTier)=>tier==='open'?'ranked-cup-start':`ranked-${tier}-start`;
export type RankedEntryReview=Readonly<{tier:RankedEntryTier;career:number;seq:number}>;
/** Never reserve or admit a competition: only keep a return target during an
 * explicit athlete review. A new career/settled set or active event invalidates it. */
export function validRankedEntryReview(target:RankedEntryReview|undefined,career:number,seq:number,
  blocked:boolean,available:(tier:RankedEntryTier)=>boolean):RankedEntryReview|undefined{
 return target&&target.career===career&&target.seq===seq&&!blocked&&available(target.tier)?target:undefined;
}
