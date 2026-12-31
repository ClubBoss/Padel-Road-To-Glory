import {expect,it,vi} from 'vitest';
import {newRouteHandoffs} from './routeHandoffs';

it('runs a cold-route action only when the actual destination commits, once',()=>{
 const handoffs=newRouteHandoffs<'home'|'career'|'matchday'>(),act=vi.fn();
 handoffs.cancel();handoffs.add('career',act);
 handoffs.flush('home');expect(act).not.toHaveBeenCalled();
 handoffs.flush('career');handoffs.flush('career');expect(act).toHaveBeenCalledTimes(1);
});

it('cancels superseded routes and any stale actions when a handoff itself navigates',()=>{
 const handoffs=newRouteHandoffs<'home'|'career'|'matchday'>(),stale=vi.fn(),next=vi.fn();
 handoffs.add('career',stale);
 handoffs.cancel();handoffs.add('matchday',()=>handoffs.cancel());handoffs.add('matchday',stale);
 handoffs.flush('career');handoffs.flush('matchday');expect(stale).not.toHaveBeenCalled();
 handoffs.add('home',next);handoffs.flush('home');expect(next).toHaveBeenCalledTimes(1);
});
