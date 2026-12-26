import {expect,it} from 'vitest';
import {validRankedEntryReview,rankedEntryTestId,rankedEntryLabel,rankedEntryOpponent} from './rankedEntryPreparation';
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

it('reads the real first opponent in the eligible field and never borrows another tier or ordinary rival',()=>{
 const ready={ready:true as const,roster:[{name:'Mia & Leo'},{name:'Rafa & Bea'},{name:'Lina & Hugo'}]};
 expect(rankedEntryOpponent('regional',undefined,{regional:ready})).toBe('Mia & Leo');
 expect(rankedEntryOpponent('regional',undefined,{regional:{ready:false},open:ready})).toBeUndefined();
 expect(rankedEntryOpponent('world',undefined,{regional:ready})).toBeUndefined();
 expect(rankedEntryOpponent('league',['Bruno & Alba','Santi & Clara'],{})).toBe('Bruno & Alba');
 expect(rankedEntryOpponent('league',undefined,{})).toBeUndefined();
});
