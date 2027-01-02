import {expect,it,vi} from 'vitest';
import {arenaCopy,arenaPair} from './alphaArenaLabels';
import {titlePrize} from './AlphaJourneyProgress';
import {titleName} from './view';

it('keeps historical/default terminology intact and changes only explicitly admitted Alpha display labels',()=>{
 expect(arenaCopy('The Crown is yours',false)).toBe('The Crown is yours');
 expect(arenaCopy('The Crown is yours',true)).toBe('The Arena title is yours');
 expect(arenaCopy('Crown Mastery',true)).toBe('Arena Mastery');
 expect(arenaCopy('World Cup · Crown Champion',true)).toBe('World Cup · Crown Champion');
 expect(arenaCopy('Real final won · Crown Champion',true)).toBe('Real final won · Crown Champion');
 expect(arenaCopy('The Crown: all four club titles',true)).toBe('Arena Champion: all four club titles');
 expect(titlePrize(3)).toBe('the Arena title and access to world competition');
 const legacy=titleName('club-3');
 vi.stubGlobal('location',{search:'?unifiedAlphaTest=1'});
 try {
   expect(arenaPair(['Crown champion','legacy translation'])).toEqual(['Arena Champion','legacy translation']);
   expect(titleName('club-3')[0]).toBe('Arena Champion: club title');
   expect(titleName('league-1')[0]).toContain('World League');
   expect(titleName('cup-world')[0]).not.toContain('Crown Champion');
 } finally {vi.unstubAllGlobals();}
 expect(titleName('club-3')).toEqual(legacy);
});
