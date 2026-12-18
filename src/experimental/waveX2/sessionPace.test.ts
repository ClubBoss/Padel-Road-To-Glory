import { describe, expect, it } from 'vitest';
import { openingPace, sessionPaceEnabled } from './sessionPace';

describe('ordinary one-shot Matchday pace', () => {
  it('admits only an explicit local ordinary playtest option', () => {
    const enabled = (search: string, path='/playtest') => sessionPaceEnabled(path, new URLSearchParams(search));
    expect(enabled('sessionPace1=1')).toBe(true);
    for (const args of ['','sessionPace1=0','sessionPace1=1&sessionPace1=1',
      ...['liveChangeover1','cup','arena','proof','offline','localoffline','savekey','entry'].map(key => 'sessionPace1=1&'+key+'=1')]) {
      expect(enabled(args)).toBe(false);
    }
    expect(enabled('sessionPace1=1','/career/live')).toBe(false);
  });

  it('opens at 3 only for the exact fresh committed draft selected through Play', () => {
    const draft = {};
    const state = {draft};
    const scope = {enabled:true, current:state, prepared:state, fresh:true, ordinary:true};
    expect(openingPace(scope)).toBe(3);
    expect(openingPace({...scope,prepared:{draft}})).toBe(1);
    expect(openingPace({...scope,prepared:undefined})).toBe(1);
    expect(openingPace({...scope,fresh:false})).toBe(1);
    expect(openingPace({...scope,ordinary:false})).toBe(1);
    expect(openingPace({...scope,enabled:false})).toBe(1);
  });
});
