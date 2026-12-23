import {expect,it} from 'vitest';
import {validRankedEntryReview,rankedEntryTestId,rankedEntryLabel} from './rankedEntryPreparation';
it('preserves reviewed exact tier across lawful build revisions, never across another match or unavailable entry',()=>{
 const target={tier:'regional' as const,career:123,seq:75};
 const available=(tier:string)=>tier==='regional';
 expect(validRankedEntryReview(target,123,75,false,available)).toBe(target);
 expect(validRankedEntryReview(target,123,76,false,available)).toBeUndefined();
 expect(validRankedEntryReview(target,124,75,false,available)).toBeUndefined();
 expect(validRankedEntryReview(target,123,75,true,available)).toBeUndefined();
 expect(validRankedEntryReview(target,123,75,false,()=>false)).toBeUndefined();
 expect(rankedEntryTestId('open')).toBe('ranked-cup-start');
 expect(rankedEntryLabel('regional',(_,ru)=>ru)).toBe('Региональный кубок');
});
