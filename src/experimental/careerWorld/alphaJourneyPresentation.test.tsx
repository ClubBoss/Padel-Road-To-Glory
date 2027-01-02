import {renderToStaticMarkup} from 'react-dom/server';
import {describe,expect,it} from 'vitest';
import {newGame} from '../../../scripts/economy-pilot/playable';
import {MemoryAuthority} from '../liveSettlement/authority';
import {freshRoad,ROAD_SIZES,ROAD_TITLE_AT,roadRounds,roadNext,roadOpponent} from '../longTerm/preCrownRoad';
import {DELTA_ARENA_EVENTS,type DeltaState} from '../w19/deltaEngine';
import type {IncSave} from '../incrementalV02/extension';
import type {CupProgress} from '../careerReputation/model';
import {AlphaClubTrail,AlphaRatingGate,AlphaWorldTrail} from './AlphaJourneyProgress';
import {RoundCard,RoadDoor,RoundBack} from './AlphaGuide';
import {RoadProvider,RoadTicket,type RoadView} from './roadView';
import {CareerWorldPanel} from './CareerWorld';
import {careerGoals} from './ambition';
import {listDue,pairList} from './ladder';
import {listIntent} from '../waveX2/waveX2Model';
import {EventSet,EventTicket,type EventNow} from './EventBoard';

const ALPHA={sportMasteryFreshV1:1,arenaWinTourTestV1:1,ratingTestV1:1,preCrownTestV1:1,rarityPoolV1:7,equipmentBalanceV1:1,skillWeb:2,unifiedAlphaTestV1:1} as const;
const seed=Date.UTC(2026,11,29,8);
const fresh=async()=>(await newGame(new MemoryAuthority(),'rpg3',false,false,2,true,true,true,true,false,true,false,false,false,true,ALPHA).open(seed)).save as IncSave;
const view=(career:DeltaState,rating:number,disabled=false):RoadView=>({career,rating,disabled,enter:()=>{},play:()=>{}});
const t=(en:string)=>en;
const titles={open:1,regional:1,national:1,world:1} as const;

describe('Unified Alpha presentation from existing road and division authority',()=>{
  it('shows actual 4/8/8/16 bracket and same standing opponent on Home/Career/Match; no future opponent is asserted',async()=>{
    const save=await fresh();
    for(let chapter=0;chapter<ROAD_SIZES.length;chapter++){
      // UI-only state shape: no grant or settlement, existing road reader supplies the exact opponent.
      const wins=Array.from({length:roadRounds(chapter)-1},(_,i)=>i+1);
      const state:DeltaState={...save.delta,cleared:chapter,roadV1:{...save.delta.roadV1!,entered:1,active:{kind:'open',chapter,edition:1,wins}}};
      const before=structuredClone(state);
      const opponent=roadOpponent(state,state.roadV1!.active!,wins.length).name;
      expect(roadNext(state)!.mark.round).toBe(wins.length);
      const html=renderToStaticMarkup(<RoadProvider value={view(state,ROAD_TITLE_AT[chapter]!)}>
        <RoadTicket plan="net_pressure"/><RoundCard plan="net_pressure" onPlan={()=>{}}/>
      </RoadProvider>);
      expect(html.match(new RegExp(opponent.replace('&','&amp;'),'g'))?.length).toBeGreaterThanOrEqual(2);
      expect(html).toContain(`Round ${wins.length+1} of ${roadRounds(chapter)} · ${ROAD_SIZES[chapter]} pairs`);
      expect(html.match(/data-testid="alpha-road-progress"/g)).toHaveLength(2);
      expect(html).toContain('Play the final');
      const back=renderToStaticMarkup(<RoadProvider value={view(state,0)}><RoundBack onBack={()=>{}}/></RoadProvider>);
      expect(back).toContain('Back to the Knockout final');
      expect(back).toContain('aria-label="Back to the ');
      expect(state).toEqual(before);
    }
  });
  it('shows actual rating progress and preserves locked admission and the ordinary/pre-Crown TEST display',async()=>{
    const save=await fresh(),state=save.delta,need=ROAD_TITLE_AT[0];
    const render=(rating:number)=>renderToStaticMarkup(<RoadProvider value={view(state,rating)}><RoadTicket/><RoadDoor onOrdinary={()=>{}}/></RoadProvider>);
    expect(render(need-1)).toContain(`${need-1} / ${need}`);
    expect(render(need-1)).not.toContain('road-enter-title');
    expect(render(need)).toContain('road-enter-title');
    expect(renderToStaticMarkup(<AlphaRatingGate chapter={2} rating={-1}/>)).toContain('0%');
    const old={...state,roadV1:freshRoad()};
    expect(renderToStaticMarkup(<AlphaClubTrail career={old}/>)).toBe('');
    const legacy=renderToStaticMarkup(<RoadProvider value={view(old,0)}><RoadTicket/><RoundCard plan="balanced" onPlan={()=>{}}/></RoadProvider>);
    expect(legacy).not.toContain('alpha-road-progress');
    expect(legacy).toContain('Championship opens at rating');
    expect(legacy).toContain('Road to the Crown');
    expect(render(need-1)).toContain('Club Championships');
    expect(render(need-1)).not.toContain('Road to the Crown');
  });
  it('replaces the obsolete primary club-goal CTA only when explicitly given the Alpha road, preserving the personal goal doorway',async()=>{
    const save=await fresh(),inc=save.inc!,state={...save.delta,matchSeq:3},career=careerGoals(state,save.rpg,inc),next=career.goals[0];
    const base={state,inc,career,next,onNext:()=>{},act:()=>true,disabled:false,t,ru:false};
    const normal=renderToStaticMarkup(<CareerWorldPanel {...base}/>);
    expect(normal).toContain('wx-career-now');
    expect(normal).toContain('cw-goal-go');
    const alpha=renderToStaticMarkup(<RoadProvider value={view(state,0)}><CareerWorldPanel {...base} primaryRoad={<RoadTicket/>}/></RoadProvider>);
    expect(alpha).toContain('alpha-career-primary');
    expect(alpha).toContain('road-enter-open');
    expect(alpha).not.toContain('cw-goal-go');
    expect(alpha).toContain('alpha-personal-goals');
    expect(alpha).toContain('cw-ambition-open');
  });
  it('shows real World Cup gate, progressing divisions and completed league without suggesting a new award',()=>{
    const show=(cups:CupProgress)=>renderToStaticMarkup(<AlphaWorldTrail cups={cups}/>);
    const crown=show({titles:{},open:[],defended:2,gate:{tier:'open',need:3},division:{div:3,have:0,need:4,open:false}});
    expect(crown).toContain('Road: Open Cup · 2/3 Arena title wins');
    expect(crown).not.toContain('available');
    expect(crown).not.toContain('Crown');
    expect(show({titles:{open:1,regional:1,national:1},open:['world']})).not.toContain('Crown Champion');
    expect(show({titles,open:[],division:{div:3,have:0,need:5,open:true}})).toContain('World Cup · Crown Champion');
    for(const div of [3,2,1] as const){
      const html=show({titles,open:[],division:{div,have:2,need:5,open:true}});
      expect(html).toContain('World League '+({3:'III',2:'II',1:'I'}[div])+' · 2/5 wins');
      expect(html.match(/data-state="won"/g)).toHaveLength(4+(3-div));
      expect(html.match(/aria-current="step"/g)).toHaveLength(1);
    }
    expect(show({titles,open:[],division:{div:0,have:5,need:5,open:true}})).toContain('World League complete');
  });
  it('shows the continuous path in the existing Career card only, and distinguishes live rating, earned qualification and actual title',async()=>{
    const save=await fresh(),state=save.delta;
    const club=renderToStaticMarkup(<AlphaClubTrail career={state} fullRoad/>);
    expect(club).toContain('Hometown');
    expect(club).toContain('World · Crown');
    expect(club.match(/aria-current="step"/g)).toHaveLength(1);
    expect(club.match(/data-state="won"/g)).toBeNull();
    expect(renderToStaticMarkup(<AlphaClubTrail career={state}/>)).not.toContain('alpha-full-road');
    const gate={tier:'open' as const,have:475,need:510,current:460,earned:false};
    const cups:CupProgress={titles:{},open:[],ratingJourney:true,ratingGate:gate};
    const locked=renderToStaticMarkup(<AlphaWorldTrail cups={cups} clubTitles={4}/>);
    expect(locked).toContain('Best qualification rating 475/510');
    expect(locked).toContain('Current rating 460 · Reach 510');
    expect(locked).not.toContain('Arena title wins');
    expect(locked).not.toContain('available');
    expect(locked.match(/data-state="won"/g)).toHaveLength(4);
    const earned={...cups,ratingGate:{...gate,have:515,earned:true},open:['open' as const]};
    const retained=renderToStaticMarkup(<AlphaWorldTrail cups={earned}/>);
    expect(retained).toContain('Open Cup available');
    expect(retained).toContain('Qualification retained · Best 515');
    expect(retained).not.toContain('Crown Champion');
    const blocked=renderToStaticMarkup(<AlphaWorldTrail cups={{...earned,open:[]}}/>);
    expect(blocked).toContain('Qualification retained');
    expect(blocked).not.toContain('available');
    expect(renderToStaticMarkup(<AlphaWorldTrail cups={{titles,open:[],ratingJourney:true}}/>)).toContain('World Cup · Crown Champion');
  });
  it('reads actual World rivals completion alongside the completed League and no new award',()=>{
    const complete={titles,open:[],division:{div:0,have:5,need:5,open:true}} as CupProgress;
    const mastery={round:2,beaten:12,of:81,total:93};
    const html=renderToStaticMarkup(<AlphaWorldTrail cups={complete} mastery={mastery}/>);
    expect(html).toContain('World League complete');
    expect(html).toContain('World rivals · Round 2/3 · 12/81 pairs');
    expect(html).toContain('93/243 challenges complete');
    expect(html.match(/data-state="won"/g)).toHaveLength(7);
    expect(html).not.toContain('aria-current="step"');
    const done=renderToStaticMarkup(<AlphaWorldTrail cups={complete} mastery={{round:3,beaten:81,of:81,total:243}}/>);
    expect(done).toContain('World rivals complete');
    expect(done).not.toContain('Next on your list');
    expect(renderToStaticMarkup(<AlphaWorldTrail cups={{...complete,division:{div:1,have:2,need:5,open:true}}} mastery={mastery}/>)).not.toContain('alpha-world-mastery');
  });
  it('puts the offered mastery match first only when the player has not chosen another goal',async()=>{
    const save=await fresh(),inc=save.inc!;
    // Read-only presentation fixture: no title, mastery win or other outcome is granted.
    const state:DeltaState={...save.delta,cleared:4,titles:4,matchSeq:400,wins:300,localWins:0,arenaMedals:[...DELTA_ARENA_EVENTS]};
    const world={...inc.world!,crown:{n:0,from:state.matchSeq+2,run:0,best:0,met:{}}};
    const cups:CupProgress={titles,open:[],division:{div:0,have:5,need:5,open:true}};
    const row=listDue(state,world)!,offer=listIntent(state,row,true)!;
    expect(offer?.call?.id).toBe(row.pair.id);
    const road={season:{titles,history:[],access:{},can:[],road:{division:cups.division}},plan:'balanced' as const,callOffer:offer};
    const career=careerGoals(state,save.rpg,{...inc,world},undefined,true,cups,false,road);
    expect(career.goals[0]).toMatchObject({id:'world-list-next',pair:row.pair.name});
    const html=renderToStaticMarkup(<CareerWorldPanel worldJourney={<AlphaWorldTrail cups={cups} mastery={pairList(state,world)}/>} state={state} inc={{...inc,world}} career={career} next={career.goals[0]} onNext={()=>{}} act={()=>true} disabled={false} t={t} ru={false}/>);
    expect(html).toContain(row.pair.name.replace('&','&amp;'));
    expect(html).toContain('alpha-world-mastery');
    expect(html.match(/data-testid="cw-goal-go"/g)).toHaveLength(1);
    const personal=careerGoals(state,save.rpg,{...inc,world:{...world,ambition:'skill-power'}},undefined,true,cups,false,road);
    expect(personal.goals[0]).toMatchObject({id:'skill-power',mine:true});
  });
  it('shares the same late road with existing Home and Match event actions, and changes no ordinary event rendering',()=>{
    const event:EventNow={id:'league',division:2,name:'World League II',next:'Santi & Clara',leg:1,of:2,played:[{rival:'Bruno & Alba',won:true,gamesFor:5,gamesAgainst:4}]};
    const journey=<AlphaWorldTrail cups={{titles,open:[],division:{div:2,have:3,need:5,open:true}}}/>;
    const home=renderToStaticMarkup(<EventTicket event={event} journey={journey} disabled={false} onGo={()=>{}}/>);
    const props={event,you:'Alex',partner:'mateo',plan:'balanced' as const,onPlan:()=>{},resume:false,pending:false,disabled:false,canLeave:true,onPlay:()=>{},onLeave:()=>{},t};
    const match=renderToStaticMarkup(<EventSet {...props} journey={journey}/>);
    for(const html of [home,match]){
      expect(html).toContain('World League II');
      expect(html).toContain('Road: World League II · 3/5 wins');
      expect(html).toContain('Set 2 of 2');
      expect(html.match(/alpha-world-progress/g)).toHaveLength(1);
    }
    expect(home.match(/cw-event-go/g)).toHaveLength(1);
    expect(match.match(/ranked-league-play/g)).toHaveLength(1);
    expect(renderToStaticMarkup(<EventSet {...props}/>)).not.toContain('alpha-world-progress');
  });
});
