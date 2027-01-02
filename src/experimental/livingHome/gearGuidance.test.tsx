import { renderToStaticMarkup } from 'react-dom/server';
import { describe,expect,it } from 'vitest';
import { freshArchive,type ModelId,type ArchiveCase } from '../bplus/archive';
import { canPlayChampion,createDelta,deltaFrontier,DELTA_ARENA_EVENTS,type DeltaState } from '../w19/deltaEngine';
import { freshLiving } from './rules';
import { gearGuidance,earnedGearRoute } from './gearGuidance';
import { ReadyCard } from './LivingHome';
import { gearStrength } from './demands';
import { veiled } from '../careerWorld/sealedCases';

const start=():DeltaState=>({...createDelta(123),livingV1:freshLiving(),archive:freshArchive('sport-stable')});
/** Presentation projections only: no fixture is encoded, adopted, rewarded or claimed as a played career. */
const late=():DeltaState=>{
  const base={...start(),cleared:4,titles:4,localWins:2,arenaMedals:[...DELTA_ARENA_EVENTS]};
  const rivals=Object.fromEntries(deltaFrontier(base).ordinaryRivals.map(r=>[r.name,{played:5,won:5}]));
  return {...base,world:{functional:true,rivals} as unknown as DeltaState['world']};
};
describe('Living Home readiness guidance, no authority writes',()=>{
  it('points to exact owned fitting, not the player’s alternate racket role',()=>{
    const d=start(),owned=['1:racket:common:drive','4:racket:legendary:precision','2:shoes:rare'] as ModelId[];
    const state:DeltaState={...d,archive:{...d.archive!,owned,equipped:{racket:owned[0]}}};
    const control=JSON.stringify(state);
    const hint=gearGuidance(state,19,'balanced');
    expect(hint).toMatchObject({kind:'compare',slot:'shoes',model:'2:shoes:rare'});
    expect(hint?.kind==='compare' && hint.after).toBe(gearStrength({...state,archive:{...state.archive!,equipped:{...state.archive!.equipped,shoes:owned[2]}}}));
    expect(JSON.stringify(state)).toBe(control);
    expect(gearGuidance({...state,livingV1:undefined},19,'balanced')).toBeUndefined();
    expect(gearGuidance(state,0,'balanced')).toBeUndefined();
  });
  it('guides toward a banked reward without leaking its model or spending PP',()=>{
    const d=start(),hidden='1:shoes:rare' as ModelId;
    const receipt:ArchiveCase={kind:'earned',milestone:'milestone:first-win',seq:1,tier:1,draws:[{id:hidden,duplicate:false}],ppHalf:0,cashCents:0};
    const state={...d,archive:{...d.archive!,owned:[hidden],cases:[receipt]}};
    expect(gearGuidance(state,1,'balanced')).toMatchObject({kind:'compare',model:hidden});
    const known=veiled(state,[receipt]);
    expect(known.archive?.owned).not.toContain(hidden);
    expect(gearGuidance(known,1,'balanced',1)).toEqual({kind:'waiting',count:1});
    expect(gearGuidance(known,1,'balanced')).not.toMatchObject({kind:'compare'});
    expect(state.archive.owned).toContain(hidden);
    expect(gearGuidance(state,1,'balanced',0)).toMatchObject({kind:'compare',model:hidden});
  });
  it('shows current series price and real PP shortage rather than promising cases for repeats',()=>{
    const d=late(),state:DeltaState={...d,archive:{...d.archive!,ppHalf:8}};
    expect(canPlayChampion(state)).toBe(true);
    expect(gearGuidance(state,16,'balanced')).toEqual({kind:'case',tier:4,price:48,balance:4,route:{kind:'tour'}});
    const enough={...state,archive:{...state.archive!,ppHalf:96}};
    expect(gearGuidance(enough,16,'balanced')).toEqual({kind:'case',tier:4,price:48,balance:48});
    expect(earnedGearRoute({...d,arenaMedals:[]},'balanced')).toEqual({kind:'medal',event:DELTA_ARENA_EVENTS[0]});
    const ordinary=deltaFrontier(d).ordinaryRivals[0]!.name;
    expect(earnedGearRoute({...d,localWins:0},'balanced')).toMatchObject({kind:'ordinary',name:ordinary,caseOnWin:false});
  });
  it('shows the exact guidance and an optional next-action even while body is also missing',()=>{
    const ready={ask:{body:21,gear:16},body:20,weakest:'endurance' as const,gear:15,ready:false},open=()=>undefined;
    const html=renderToStaticMarkup(<ReadyCard title="World Cup" ready={ready} onTrain={open} onGear={open} bodyHelp="Endurance 20/21 (+1) · switch from Medicine ball to train it." gearHelp="World case: 4/48 PP; need 44." earn={{label:'Earn PP · Arena tours',open}}/>);
    expect(html).toContain('Endurance 20/21 (+1)');expect(html).toContain('need 44.');expect(html).toContain('data-testid="lh-earn-gear"');expect(html).not.toContain('Sets bring cases');
  });
});

it('keeps exact completed requirements and the owned comparison directly reachable in a compact Matchday card',()=>{
 const open=()=>undefined,ready={ask:{body:5,gear:1},body:5,weakest:'power' as const,gear:0,ready:false};
 const hint='Compare Shorts · Common · Tier 1 (+0.9 kit points; strength 0).';
 const html=renderToStaticMarkup(<ReadyCard compactMatchday title="Title of Municipal Club" ready={ready} wins={{have:2,need:2}} onTrain={open} onGear={open} gearHelp={hint}/>);
 expect(html).toContain('data-testid="lh-match-ready"');
 expect(html).toContain('Wins 2/2');expect(html).toContain('Power 5/5');
 expect(html).toContain(hint);
 expect(html).toContain('data-testid="lh-ready-gear"');
 expect(html).not.toMatch(/data-testid="lh-ready-gear"[^>]*disabled/);
 expect(renderToStaticMarkup(<ReadyCard compactMatchday title="Title" ready={{...ready,body:4}} wins={{have:2,need:2}} onTrain={open} onGear={open} gearHelp={hint}/>)).not.toContain('data-testid="lh-match-ready"');
});


it('shows actual rating and wins as separate title requirements, including a retained qualification',()=>{
  const open=()=>undefined, ready={ask:{body:10,gear:6},body:9,weakest:'agility' as const,gear:6,ready:false};
  for(const compactHome of [false,true]){
    const html=renderToStaticMarkup(<ReadyCard title="Title of Coastal Masters" ready={ready} wins={{have:2,need:2}} clubRating={{points:6,of:8,open:false}} compactHome={compactHome} onTrain={open} onGear={open}/>);
    expect(html).toContain('Club rating 6/8'); expect(html).toContain('Wins: 2 of 2, done'); expect(html).toContain('Agility: 9 of 10'); expect(html).toContain('Gear: 6 of 6, done');
    expect(html).not.toContain('Qualified');
  }
  const blocked=renderToStaticMarkup(<ReadyCard title="Title" ready={{...ready,body:10,ready:true}} wins={{have:2,need:2}} clubRating={{points:6,of:8,open:false}} onTrain={open} onGear={open}/>);
  expect(blocked).not.toContain('data-done'); expect(blocked).toContain('Win sets of this club');
  const retained=renderToStaticMarkup(<ReadyCard title="Title" ready={{...ready,body:10,ready:true}} wins={{have:2,need:2}} clubRating={{points:6,of:8,open:true}} onTrain={open} onGear={open}/>);
  expect(retained).toContain('Club rating 6/8 · Qualified'); expect(retained).toContain('data-done="true"');
});
