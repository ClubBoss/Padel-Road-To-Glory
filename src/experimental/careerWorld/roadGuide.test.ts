import { describe,it,expect,vi } from 'vitest';
import { createDelta,DELTA_ARENA_EVENTS,deltaFrontier,type DeltaState } from '../w19/deltaEngine';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { freshArchive } from '../bplus/archive';
import { freshLiving } from '../livingHome/rules';
import { freshWorldBlock,type RivalMemory } from './model';
import { roadGuide,resumableRoad,sideRoad,type RoadGuideContext } from './roadGuide';
import { listDue,listOrder,pairList } from './ladder';
import { freshRoad } from '../longTerm/preCrownRoad';
import { rivalKey } from './rivalIdentity';
import { seasonEvents,type SeasonSources } from './season';
import { createArchiveCareer } from '../v10g/sportFirst';
import { crownCall } from './crown';
import { callIntent, listIntent } from '../waveX2/waveX2Model';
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
 it('routes rating qualification to Match without guessing a pair, a win or a new gate',()=>{
   const d=d0(),w=freshWorldBlock(d),ratingGate={tier:'open' as const,have:475,need:510,current:460,earned:false};
   const c=ctx({access:{open:{ready:false,reason:'rating-required'}},road:{ratingJourney:true,ratingGate}});
   const g=roadGuide(d,w,c,'world')!;
   expect(g).toMatchObject({route:'match',have:475,need:510,id:'rating-open'});
   expect(g.title[0]).toContain('Reach rating 510');
   expect(g.brings?.[0]).toContain('Current rating 460');
   expect(g.choice).toBeUndefined();
   expect(g.arena).toBeUndefined();
   const event=seasonEvents(c.season)[0]!;
   expect(event.state).toBe('locked');
   expect(event.need?.[0]).toBe('Reach rating 510');
   expect(event.way).toEqual({have:475,need:510,kind:'rating'});
   const earned=ctx({can:['open'],road:{ratingJourney:true,ratingGate:{...ratingGate,have:515,earned:true}}});
   expect(roadGuide(d,w,earned,'world')).toMatchObject({route:'cup',tier:'open'});
   const activity=ctx({blocker:'drill',access:{open:{ready:true,roster:[]}},road:{ratingJourney:true,ratingGate:{...ratingGate,have:515,earned:true}}});
   expect(seasonEvents(activity.season)[0]?.state).toBe('locked');
   expect(seasonEvents(activity.season)[0]?.way).toBeUndefined();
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
 it('keeps the offered official list pair primary even with optional rewards and sealed cases waiting',()=>{
   const d=d0(), w={...freshWorldBlock(d),crown:{n:0,from:d.matchSeq+2,run:0,best:0,met:{}}};
   const c=ctx({access:{open:{ready:false,reason:'defences-required'}},road:{defended:1}});
   const offer=listDue(d,w)!;
   expect(roadGuide(d,w,c,'world')?.choice).toEqual({kind:'cup',event:DELTA_ARENA_EVENTS[0]});
   const projected={rivalName:offer.pair.name,list:offer.no};
   expect(roadGuide(d,w,{...c,listOffer:projected},'world')).toMatchObject({route:'match',pair:offer.pair.name,choice:{kind:'call'}});
   expect(roadGuide(d,w,{...c,listOffer:projected,waitingCases:2},'world')).toMatchObject({route:'match',pair:offer.pair.name,choice:{kind:'call'}});
   const noMedal={...d,arenaMedals:[...DELTA_ARENA_EVENTS],localWins:0};
   const noMedalRow=listDue(noMedal,w)!;
   expect(roadGuide(noMedal,w,{...c,listOffer:{rivalName:noMedalRow.pair.name,list:noMedalRow.no},waitingCases:2},'world')).toMatchObject({route:'match',pair:noMedalRow.pair.name,choice:{kind:'call'}});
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
 it('keeps actual due Crown call primary during an active tour, never substituting a predicted list or ranking event',()=>{
   // Predicate-matching presentation fixture, not an earned or signed career.
   const base=createArchiveCareer(1000,'sport-stable');
   const d:DeltaState={...base,cleared:4,titles:4,matchSeq:75,localWins:2,arenaMedals:[...DELTA_ARENA_EVENTS],
     athlete:{...base.athlete,economy:{...base.athlete.economy,ledgerVersion:2}},
     tour:{completed:{styles:0,mastery:0},active:{format:'styles',rounds:[]}}};
   const w={...freshWorldBlock(d),crown:{n:0,from:d.matchSeq,run:0,best:0,met:{}}};
   const due=callIntent(d,crownCall(d,w),true)!;
   expect(due.call).toBeDefined();expect(due.lateLive).toBe(true);
   const c={...ctx(),callOffer:due};
   const before=JSON.stringify(d),g=resumableRoad(d,c)!;
   expect(g).toMatchObject({id:'crown-before-tour',route:'match',choice:{kind:'call'},pair:due.rivalName});
   expect(g.title[0]).toBe(`Crown set: ${due.rivalName}`);
   expect(g.brings?.[0]).toBe('Styles tour also active · 0/3 rounds won');
   const choose=vi.fn(),arena=vi.fn();followGoal(g,{choose,arena},true);
   expect(choose).toHaveBeenCalledWith({kind:'call'},true);expect(arena).not.toHaveBeenCalled();
   const waiting={...w,crown:{...w.crown,from:d.matchSeq+2}};
   expect(callIntent(d,crownCall(d,waiting),true)).toBeUndefined();
   expect(resumableRoad(d,{...c,callOffer:undefined})).toMatchObject({arena:'resume'});
   const row=listDue(d,waiting)!;
   const list=listIntent(d,row,true);
   // Even if a lawful list offer is projected, it cannot masquerade as a due Crown call.
   expect(resumableRoad(d,{...c,callOffer:list??{...due,list:row.no}})).toMatchObject({arena:'resume'});
   expect(resumableRoad(d,{...c,season:{...c.season,active:{id:'league',leg:1,next:'Actual pair',division:3}}})).toMatchObject({route:'cup',tier:'league'});
   expect(JSON.stringify(d)).toBe(before);
 });
 it('route is only a choice/review, never a start, and preserves existing callbacks',()=>{
   const choose=vi.fn(),arena=vi.fn(),gearSlot=vi.fn(),routes={choose,arena,gearSlot};
   const common={id:'test',term:'season' as const,title:['A','A'] as const,have:0,need:1};
   followGoal({...common,route:'match',choice:{kind:'call'}},routes,true);
   followGoal({...common,route:'match',arena:'resume'},routes,false);
   followGoal({...common,route:'gear',gearSlot:'shoes'},routes,true);
   expect(choose).toHaveBeenCalledWith({kind:'call'},true);expect(arena).toHaveBeenCalledWith('resume',false);expect(gearSlot).toHaveBeenCalledWith('shoes',true);
 });
 it('offers varied lawful waiting alternatives (sealed cases, active rivalry, veteran Rival Book) without changing Crown cadence',()=>{
   const vet = FRONTIERS[0]!.ordinaryRivals[0]!;
   const base = d0();
   const d: DeltaState = {
     ...base,
     localWins: 0,
     arenaMedals: [...DELTA_ARENA_EVENTS],
     development: { home: 0, coach: 0 } as unknown as DeltaState['development'],
     athlete: { ...base.athlete, economy: { ...base.athlete.economy, ledgerVersion: 2 } },
     world: {
       functional: true,
       importedSets: 0,
       rivals: {
         ...base.world!.rivals,
         [vet.name]: { won: 1, played: 1 },
       },
     } as unknown as DeltaState['world'],
   };
   const c = ctx({ access: { open: { ready: false, reason: 'defences-required' } }, road: { defended: 1 } });
   const wBase = { ...freshWorldBlock(d), crown: { n: 0, from: d.matchSeq + 2, run: 0, best: 0, met: {} } };
   // When earnedGearRoute is unavailable (localWins = 0, ordinary rivals already beaten), waitingCases routes to Gear first.
   const sealed = roadGuide(d, wBase, { ...c, waitingCases: 2 }, 'world');
   expect(sealed).toMatchObject({ route: 'gear', earnedCase: true, title: ['Next challenger in 2 sets', 'Next challenger in 2 sets'] });
   expect(sealed?.brings?.[0]).toContain('Open 2 earned cases');
   // With no waiting cases and a 2-loss streak against an Arena rival, offers to settle the grudge.
   const ord = deltaFrontier(d).ordinaryRivals[0]!.name;
   const grudgeWorld = {
     ...wBase,
     rivals: { [ord]: { won: 0, lost: 2, run: -2, first: [d.matchSeq - 1, 0, 3, 6] as const, last: [d.matchSeq, 0, 2, 6] as const, plans: {} } },
   };
   // The list leads, exactly as on Home and Match; the rivalry is offered beside it.
   const list = listDue(d, grudgeWorld)!;
   expect(roadGuide(d, grudgeWorld, c, 'world')?.id).not.toMatch(/^list-/);
   expect(roadGuide(d, grudgeWorld, {...c,listOffer:{rivalName:'Wrong pair',list:list.no}}, 'world')?.id).not.toMatch(/^list-/);
   expect(roadGuide(d, grudgeWorld, {...c,listOffer:{rivalName:list.pair.name,list:list.no+1}}, 'world')?.id).not.toMatch(/^list-/);
   const eligible = {...c,listOffer:{rivalName:list.pair.name,list:list.no}};
   const main = roadGuide(d, grudgeWorld, eligible, 'world');
   expect(main).toMatchObject({ choice: { kind: 'call' }, pair: listDue(d, grudgeWorld)!.pair.name });
   expect(main?.title[0]).toBe(`Next on your list: ${listDue(d, grudgeWorld)!.pair.name}`);
   const grudge = sideRoad(d, grudgeWorld, eligible, main);
   expect(grudge).toMatchObject({ choice: { kind: 'ordinary', name: ord } });
   expect(grudge?.brings?.[0]).toContain('2 losses in a row');
   expect(grudge?.brings?.[0]).toContain('no new case promised');
   // Without a grudge, offers an unfinished earlier-club veteran rivalry for Rival Book variety.
   const blankRow=listDue(d,wBase)!;
   const blankEligible={...c,listOffer:{rivalName:blankRow.pair.name,list:blankRow.no}};
   expect(sideRoad(d, wBase, blankEligible, roadGuide(d, wBase, blankEligible, 'world'))?.veteran).toBeUndefined();
   const vetGoal = sideRoad(d, wBase, {...blankEligible,allowVeteran:true}, roadGuide(d, wBase, {...blankEligible,allowVeteran:true}, 'world'));
   // Without a list step there is nothing to stand beside.
   expect(sideRoad(d, wBase, c, sealed)).toBeUndefined();
   expect(vetGoal).toMatchObject({ veteran: { club: 0, rival: vet.name } });
   expect(vetGoal?.brings?.[0]).toContain('Veteran rivalry');
   expect(vetGoal?.brings?.[0]).toContain('no new case promised');
 });
 it('identifies running training as the real blocker instead of claiming another event is active',()=>{
   const d=d0(),c=ctx({access:{open:{ready:true,roster:[]}},can:[],blocker:'drill'});
   const openEv=seasonEvents(c.season).find(e=>e.id==='open')!;
   expect(openEv.blocker).toBe('drill');
   expect(openEv.need?.[0]).toContain('running training');
   expect(openEv.need?.[0]).not.toContain('current event');
   const guide=roadGuide(d,freshWorldBlock(d),c,'open');
   expect(guide).toMatchObject({route:'home',panel:'drill'});
   expect(guide?.title[0]).toContain('Finish or stop training');
 });
 it('does not promise qualification from replaying an already-known veteran when the roster is incomplete',()=>{
   const vet = FRONTIERS[0]!.ordinaryRivals[0]!;
   const base = d0();
   const d: DeltaState = {
     ...base,
     development: { home: 0, coach: 0 } as unknown as DeltaState['development'],
     athlete: { ...base.athlete, economy: { ...base.athlete.economy, ledgerVersion: 2 } },
     world: {
       functional: true,
       importedSets: 0,
       rivals: { ...base.world!.rivals, [vet.name]: { won: 1, played: 1 } },
     } as unknown as DeltaState['world'],
   };
   const c=ctx({titles:{open:1},access:{regional:{ready:false,reason:'veteran-roster-required'}}});
   const guide=roadGuide(d,freshWorldBlock(d),{...c,allowVeteran:true},'regional');
   expect(guide?.veteran).toBeUndefined();
   expect(guide?.brings?.[0]).toContain('revisits do not add');
 });
});

it('v7 states the actual first win objective and Crown wait, while the previous profile keeps its wording',()=>{
  const old=d0(),d={...old,archive:{...old.archive!,rarityPoolV1:7 as const}};
  const w={...freshWorldBlock(d),crown:{n:0,from:d.matchSeq+2,run:0,best:0,met:{}}};
  const row=listDue(d,w)!;
  const c={...ctx({access:{open:{ready:false,reason:'defences-required'}},road:{defended:1}}),listOffer:{rivalName:row.pair.name,list:row.no}};
  expect(roadGuide(d,w,c,'world')?.brings?.[0]).toBe('First win · Crown challenger in 2 sets');
  expect(roadGuide(old,w,c,'world')?.brings?.[0]).toContain('Pair 1 of 81');
});


describe('Unified Alpha World rivals after the League',()=>{
  const setup=()=>{
    // Read-only post-League presentation fixture, not an earned or restorable career.
    const base=createArchiveCareer(1000,'sport-stable');
    const d:DeltaState={...base,cleared:4,titles:4,matchSeq:400,localWins:0,
      arenaMedals:[...DELTA_ARENA_EVENTS],roadV1:freshRoad('ladder'),
      athlete:{...base.athlete,economy:{...base.athlete.economy,ledgerVersion:2}}};
    const world={...freshWorldBlock(d),crown:{n:0,from:d.matchSeq+2,run:0,best:0,met:{}}};
    const c=ctx({titles:{open:1,regional:1,national:1,world:1},road:{division:{open:true,div:0,have:5,need:5}}});
    return {d,world,c};
  };
  it('guides to the exact offered next pair and does not reserve, grant or settle it',()=>{
    const {d,world,c}=setup(),row=listDue(d,world)!,offered=listIntent(d,row,true)!;
    expect(offered?.call?.id).toBe(row.pair.id);
    const before=JSON.stringify({d,world}),context={...c,callOffer:offered};
    const goal=roadGuide(d,world,context)!;
    expect(goal).toMatchObject({id:'world-list-next',pair:row.pair.name,choice:{kind:'call'},have:0,need:row.of,
      brings:['Round 1/3 · First win','Round 1/3 · First win']});
    const choose=vi.fn();followGoal(goal,{choose},true);
    expect(choose).toHaveBeenCalledExactlyOnceWith({kind:'call'},true);
    expect(JSON.stringify({d,world})).toBe(before);
    const reopened=JSON.parse(before) as {d:DeltaState;world:typeof world};
    expect(roadGuide(reopened.d,reopened.world,context)).toEqual(goal);
    // An unoffered, differently chosen or stale pair must not become actionable.
    expect(roadGuide(d,world,c)).toBeUndefined();
    expect(roadGuide(d,world,{...c,callOffer:{...offered,list:row.no+1}})).toBeUndefined();
    expect(roadGuide(d,world,{...c,callOffer:{...offered,call:{...offered.call!,id:'n100'}}})).toBeUndefined();
    expect(roadGuide(d,world,{...c,callOffer:{...offered,rivalName:'another pair'}})).toBeUndefined();
    expect(roadGuide(d,world,{...c,callOffer:{...offered,call:{...offered.call!,style:row.pair.style==='power'?'control':'power'}}})).toBeUndefined();
    expect(roadGuide({...d,roadV1:freshRoad()},world,context)).toBeUndefined();
    expect(roadGuide(d,world,context,'league')).toBeUndefined();
  });
  it('uses real round counts and remaining plans, then stops when the list is complete',()=>{
    const {d,world,c}=setup(),order=listOrder(String(d.athlete.createdAtMs));
    const memory=(all:boolean):RivalMemory=>({first:[1,1,4,0],last:[1,1,4,0],best:[1,1,4,0],run:1,
      plans:all?{balanced:[1,0],net_pressure:[1,0],patient_defense:[1,0]}:{balanced:[1,0]}});
    const withPlans=(all:boolean)=>({...world,rivals:Object.fromEntries(order.map(p=>[rivalKey(d,p.name,p.id),memory(all)]))});
    const second=withPlans(false),row=listDue(d,second)!;
    const goal=roadGuide(d,second,{...c,callOffer:listIntent(d,row,true)})!;
    expect(goal).toMatchObject({have:0,need:order.length});
    expect(goal.brings?.[0]).toContain('Round 2/3');
    expect(goal.brings?.[0]).toContain('Win with');
    expect(goal.brings?.[0]).not.toContain('Standard');
    const done=withPlans(true);
    expect(pairList(d,done)).toMatchObject({round:3,beaten:order.length,total:order.length*3});
    expect(roadGuide(d,done,{...c,callOffer:listIntent(d,row,true)})).toBeUndefined();
  });
  it('does not bypass a due call or interrupt an active event',()=>{
    const {d,world,c}=setup(),due={...world,crown:{...world.crown,from:d.matchSeq}},call=crownCall(d,due)!;
    const offer=callIntent(d,call,true)!;
    expect(offer?.call?.id).toBe(call.pair.id);
    expect(roadGuide(d,due,{...c,callOffer:offer})).toMatchObject({id:'world-list-between',pair:call.pair.name,choice:{kind:'call'}});
    const active={...c,season:{...c.season,active:{id:'world' as const,leg:1 as const,next:'Actual final'}}};
    expect(roadGuide(d,due,{...active,callOffer:offer})).toBeUndefined();
    expect(resumableRoad(d,active)).toMatchObject({route:'cup',tier:'world'});
  });
});
