import {rankedRoster} from './rankedWorld';
import type {RankedPriorPoint} from './rankedCupFollowup';
export type RankedEntrySection='equipment'|'talents'|'partner';
export type RankedEntryTier='league'|'open'|'regional'|'national'|'world';
export const rankedEntryLabel=(tier:RankedEntryTier,t:(en:string,ru:string)=>string)=>({
 league:t('World League','Мировая лига'),open:t('Open Cup','Открытый кубок'),regional:t('Regional Cup','Региональный кубок'),
 national:t('National Cup','Национальный кубок'),world:t('World Championship','Мировой чемпионат'),
})[tier];
export const rankedEntryTestId=(tier:RankedEntryTier)=>tier==='open'?'ranked-cup-start':`ranked-${tier}-start`;
export type RankedEntryReview=Readonly<{tier:RankedEntryTier;career:number;seq:number;priorPoint?:RankedPriorPoint}>;
/** Never reserve or admit a competition: only keep a return target during an
 * explicit athlete review. A new career/settled set or active event invalidates it. */
export function validRankedEntryReview(target:RankedEntryReview|undefined,career:number,seq:number,
  blocked:boolean,available:(tier:RankedEntryTier)=>boolean):RankedEntryReview|undefined{
 return target&&target.career===career&&target.seq===seq&&!blocked&&available(target.tier)?target:undefined;
}

/** Preview of the actual first leg: the league starts at roster[0], and
 * cup admission freezes the first pair as your semifinal. Missing/locked
 * admission must never fall back to the unrelated ordinary rival. */
type EntryAccess=Readonly<{ready:true;roster:readonly {name:string}[]}|{ready:false}>;
export function rankedEntryOpponent(tier:RankedEntryTier,leagueReady:boolean,accesses:Readonly<Partial<Record<Exclude<RankedEntryTier,'league'>,EntryAccess>>>):string|undefined{
 if(tier==='league')return leagueReady?rankedRoster()[0].name:undefined;
 const access=accesses[tier];
 return access?.ready?access.roster[0]?.name:undefined;
}
