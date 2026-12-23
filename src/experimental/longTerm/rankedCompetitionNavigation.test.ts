import {expect,it,vi} from 'vitest';
import {revealRankedCompetition} from './rankedCompetitionNavigation';
it('opens actual Competition controls and focuses the existing cup action without entering a tournament',()=>{
 const focus=vi.fn(),scrollIntoView=vi.fn(),summary={focus:vi.fn(),scrollIntoView:vi.fn(),querySelector:()=>null};
 const cup={scrollIntoView,querySelector:()=>({focus})};
 const disclosure={open:false,querySelector:(key:string)=>key.includes('ranked-cup-priority')?cup:summary};
 const surface={querySelector:()=>disclosure} as unknown as HTMLElement;
 expect(revealRankedCompetition(surface,'cup',true)).toBe(true);
 expect(disclosure.open).toBe(true);
 expect(scrollIntoView).toHaveBeenCalledWith({block:'start',behavior:'instant'});
 expect(focus).toHaveBeenCalledWith({preventScroll:true});
 focus.mockClear();expect(revealRankedCompetition(surface,'all',false)).toBe(true);
 expect(summary.scrollIntoView).toHaveBeenCalled();
 expect(focus).not.toHaveBeenCalled();
 expect(summary.focus).not.toHaveBeenCalled();
 expect(revealRankedCompetition(null,'cup',true)).toBe(false);
});

it('opens nested lower cup entry and returns keyboard focus to that exact still-enabled action',()=>{
 const outer={tagName:'DETAILS',open:false,parentElement:null};
 const options={tagName:'DETAILS',open:false,parentElement:outer};
 const action={scrollIntoView:vi.fn(),focus:vi.fn(),parentElement:options};
 const query=vi.fn((key:string)=>key==='[data-testid="ranked-regional-start"]:not(:disabled)'?action:null);
 const disclosure=Object.assign(outer,{querySelector:query});
 expect(revealRankedCompetition({querySelector:()=>disclosure} as unknown as HTMLElement,'regional',true)).toBe(true);
 expect(outer.open).toBe(true);expect(options.open).toBe(true);
 expect(action.scrollIntoView).toHaveBeenCalledWith({block:'center',behavior:'instant'});
 expect(action.focus).toHaveBeenCalledWith({preventScroll:true});
 expect(query).toHaveBeenCalledExactlyOnceWith('[data-testid="ranked-regional-start"]:not(:disabled)');
});
