import { describe,it,expect,vi } from 'vitest';
import { createDelta,DELTA_ARENA_EVENTS,deltaFrontier,type DeltaState } from '../w19/deltaEngine';
import { freshArchive } from '../bplus/archive';
import { freshLiving } from '../livingHome/rules';
import { freshWorldBlock } from './model';
import { roadGuide,resumableRoad,type RoadGuideContext } from './roadGuide';
import { seasonEvents,type SeasonSources } from './season';
import { followGoal } from '../waveX2/CareerHorizonCard';

const d0=():DeltaState=>{
 const d={...createDelta(1796800400000),cleared:4,titles:4,matchSeq:75,localWins:2,archive:freshArchive('sport-stable')};
 return {...d,world:{functional:true,rivals:Object.fromEntries(deltaFrontier(d).ordinaryRivals.map(r=>[r.name,{won:2,played:2}]))} as unknown as DeltaState['world']};
};
const ctx=(p:Partial<SeasonSources>={}):RoadGuideContext=>({plan:'balanced',season:{titles:{},access:{},history:[],can:[],road:{defended:3,division:{div:3,have:0,need:8,open:false}},...p}});
describe('one lawful post-Crown road',()=>{
 it('takes an eligible real cup before optional repeated Arena play',()=>{
   const d=d0(),before=JSON.stringify(d),g=roadGuide(d,freshWorldBlock(d),ctx({can:['open']}));
   expect(g).toMatchObject({route:'cup',tier:'open',id:'cup-open'});
   expect(JSON.stringify(d)).toBe(before);
 });
 it('goes to the exact Crown caller when due; uses a new medal instead of empty waiting sets',()=>{
   const d=d0(),w={...freshWorldBlock(d),crown:{n:0,from:d.matchSeq,run:0,best:0,met:{}}};
   const c=ctx({access:{open:{ready:false,reason:'defences-required'}},road:{defended:1}});
   const due=roadGuide(d,w,c,'world');
   expect(due?.choice).toEqual({kind:'call'});
   const wait=roadGuide(d,{...w,crown:{...w.crown,from:d.matchSeq+2}},c,'world');
   expect(wait?.choice).toEqual({kind:'cup',event:DELTA_ARENA_EVENTS[0]});
   const all={...d,arenaMedals:[...DELTA_ARENA_EVENTS]};
   expect(roadGuide(all,{...w,crown:{...w.crown,from:d.matchSeq+2}},c,'world')).toMatchObject({arena:'choose'});
 });
 it('points to actual body or gear gates, never names hidden unopened rewards',()=>{
   const titles={open:1,regional:1,national:1},d={...d0(),livingV1:freshLiving()},c=ctx({titles,access:{world:{ready:true,roster:[]}}});
   expect(roadGuide(d,undefined,c)).toMatchObject({route:'home',panel:'drill',need:21});
   const trained={...d,athlete:{...d.athlete,axes:{power:21,agility:21,control:21}},livingV1:{...d.livingV1,endurance:{level:21,effort:0}}};
   expect(roadGuide(trained,undefined,{...c,waitingCases:2})).toMatchObject({route:'gear',brings:['Open 2 earned cases first','Open 2 earned cases first']});
   expect(roadGuide(trained,undefined,c)).toMatchObject({route:'match',choice:{kind:'cup',event:DELTA_ARENA_EVENTS[0]}});
 });
 it('finishes the enrolled division rather than presenting a newly advanced division as current',()=>{
   const c=ctx({titles:{open:1,regional:1,national:1,world:1},road:{division:{div:2,have:0,need:10,open:true}},active:{id:'league',leg:1,next:'Actual pair',division:3}});
   expect(resumableRoad(d0(),c)).toMatchObject({route:'cup',tier:'league',title:['Continue World League III','Continue World League III']});
   const event=seasonEvents(c.season).find(e=>e.id==='league')!;
   expect(event.now?.[0]).toContain('Division III');expect(event.way).toBeUndefined();
   expect(roadGuide(d0(),undefined,ctx({titles:c.season.titles,can:['league'],road:c.season.road}))).toMatchObject({id:'league-2',route:'cup',tier:'league'});
   expect(roadGuide(d0(),undefined,ctx({titles:c.season.titles,road:{division:{div:0,have:12,need:12,open:true}}}))).toBeUndefined();
 });
 it('route is only a choice/review, never a start, and preserves existing callbacks',()=>{
   const choose=vi.fn(),arena=vi.fn(),gearSlot=vi.fn(),routes={choose,arena,gearSlot};
   const common={id:'test',term:'season' as const,title:['A','A'] as const,have:0,need:1};
   followGoal({...common,route:'match',choice:{kind:'call'}},routes,true);
   followGoal({...common,route:'match',arena:'resume'},routes,false);
   followGoal({...common,route:'gear',gearSlot:'shoes'},routes,true);
   expect(choose).toHaveBeenCalledWith({kind:'call'},true);expect(arena).toHaveBeenCalledWith('resume',false);expect(gearSlot).toHaveBeenCalledWith('shoes',true);
 });
});
