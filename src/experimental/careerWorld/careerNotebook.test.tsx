import { describe, expect, it } from 'vitest';
import type { ComponentProps } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { initializeFunctionalWorld } from '../v10d/career';
import { createArchiveCareer } from '../v10g/sportFirst';
import { crownCall } from './crown';
import { callIntent, matchIntent } from '../waveX2/waveX2Model';
import { createDelta, DELTA_ARENA_EVENTS } from '../w19/deltaEngine';
import { freshCareerBlock } from '../careerReputation/model';
import { freshInc } from '../incrementalV02/state';
import { freshWorldBlock } from './model';
import { StoryScene } from './Story';
import { StoryBoard, chapterRailOffset } from './StoryBoard';
import { CareerNumbers } from './Numbers';
import { achievements } from './achievements';
import { AmbitionPicker, MentorBoard, Chronicle, TitleLog, TourBoard, SpendCard } from './CareerWorld';
import { ambitionChoices, careerGoals } from './ambition';
import type { HorizonGoal } from '../waveX2/careerHorizonPlan';
import { LongTermProvider } from '../longTerm/context';
import { WaveX2Career } from '../waveX2/WaveX2Career';

const state = initializeFunctionalWorld(createDelta(0)), inc = {...freshInc(state), career:freshCareerBlock(), world:freshWorldBlock(state)};
const board = (tab:'rivals'|'feats'|'chapters',noir=true) => renderToStaticMarkup(<StoryBoard courtNoir={noir} state={state} inc={inc} tab={tab} seen={0} onTab={()=>{}} onScene={()=>{}} onGo={()=>{}} ru={false}/>);
describe('English career notebook',()=>{
  it('lands on the current chapter without cropping its left edge, and preserves the legacy rail',()=>{
    expect(chapterRailOffset(278,2,true)).toBe(276);
    expect(chapterRailOffset(2,2,true)).toBe(0);
    expect(chapterRailOffset(278,2,false)).toBe(230);
    const html=board('chapters');
    expect(html).toContain('data-current-chapter="true"');
    expect(html.match(/data-current-chapter="true"/g)).toHaveLength(1);
    expect(html).toContain('data-testid="cw-chapter-0"');
    expect(html).not.toContain('data-testid="cw-chapter-1"');
    expect(board('chapters',false)).not.toContain('data-current-chapter');
  });
  it('puts the current authored chapter first and keeps earned archive and honest future milestones',()=>{
    const html=renderToStaticMarkup(<StoryBoard courtNoir state={{...state,matchSeq:10,wins:5,cleared:1}} inc={inc} tab="chapters" seen={1} onTab={()=>{}} onScene={()=>{}} ru={false}/>);
    expect(html).toMatch(/data-testid="cn-chapter-hero"[\s\S]*data-testid="cw-chapter-2"/);
    expect(html).toContain('Read chapter');
    expect(html).toMatch(/data-testid="cn-chapter-archive"[\s\S]*data-testid="cw-chapter-0"[\s\S]*data-testid="cw-chapter-1"/);
    expect(html).toContain('Next chapter unlock');
    expect(html).not.toContain('data-testid="cw-chapter-3"');
    expect(board('chapters',false)).not.toContain('cn-chapter-hero');
  });
  it('makes a real eligible mentor lesson the primary action and preserves locked teachers',()=>{
    const render=(s:typeof state, i:typeof inc, noir:boolean)=>renderToStaticMarkup(<MentorBoard notebook={noir} state={s} inc={i} act={()=>true} disabled={false} t={x=>x} ru={false}/>);
    const html=render(state,inc,true);
    expect(html).toContain('data-testid="cn-mentor-focus"');
    expect(html).toContain('Patience first');
    expect(html).toContain('Win a set with Defence.');
    expect(html).toContain('Take lesson');
    expect(html).toContain('1 of 6');
    expect(html.match(/data-lesson-step=/g)).toHaveLength(6);
    expect(html.match(/data-lesson-current="true"/g)).toHaveLength(1);
    expect(html).not.toContain('data-lesson-earned="true"');
    expect(html).toMatch(/data-testid="cw-mentor-1"[^>]*disabled=""/);
    expect(render(state,inc,false)).not.toContain('cn-mentor-focus');
  });
  it('shows exact record totals before optional rival and athlete detail',()=>{
    const html=renderToStaticMarkup(<CareerNumbers notebook state={{...state,matchSeq:10,wins:5,cleared:1}} ru={false} t={x=>x}/>);
    expect(html).toContain('data-testid="cn-stats-summary"');
    expect(html).toContain('data-testid="cn-career-trophy"');
    expect(html).toContain('data-earned="true"');
    expect(html).toContain('5 of 10 sets won');
    expect(html).toContain('data-testid="cn-stats-set-split"');
    expect(html).toContain('5 losses');
    expect(html).toContain('Club titles');
    expect(html).toContain('data-testid="cn-stats-rivals"');
    expect(html).toContain('cn-stats-growth');
  });
  it('distinguishes investment review from an actual funding action, with honest shortfall',()=>{
    const s={...state,matchSeq:5};
    const html=renderToStaticMarkup(<SpendCard noir state={s} inc={inc} act={()=>true} t={x=>x} ru={false} routes={{home:()=>{}}}/>);
    expect(html).toContain('>Review<');
    expect(html).toContain('Review plan');
    const rich={...s,athlete:{...s.athlete,economy:{...s.athlete.economy,cashCents:10000}}};
    const readyHtml=renderToStaticMarkup(<SpendCard noir state={rich} inc={inc} act={()=>true} t={x=>x} ru={false} routes={{home:()=>{}}}/>);
    expect(readyHtml).toContain('Best now');
    expect(readyHtml).toContain('Helps move');
    expect(html).toContain('data-testid="cn-invest-shortfall-home"');
    expect(html).toContain('to save');
    expect(renderToStaticMarkup(<SpendCard state={s} inc={inc} act={()=>true} t={x=>x} ru={false} routes={{home:()=>{}}}/>)).not.toContain('cn-invest-shortfall');
  });
  it('shows all and only the earned scenes, with one-scene rows able to stay in one line',()=>{
    const progress={...state,matchSeq:50};
    const html=renderToStaticMarkup(<StoryBoard courtNoir state={progress} inc={inc} tab="people" seen={0} onTab={()=>{}} onScene={()=>{}} ru={false}/>);
    expect(html).toContain('data-scene-count="2"');
    expect(html).toContain('data-testid="cw-person-rosa-1"');
    expect(html).toContain('data-testid="cw-person-rosa-2"');
    expect(html).not.toContain('data-testid="cw-person-rosa-3"');
    expect(html).toContain('Three loaves');
    expect(html).toContain('The rolling pin');
    expect(html).not.toContain('The two aprons');
    expect(html).not.toContain('Read 1');
    expect(html).toMatch(/data-testid="cw-person-rosa-2"[^>]*data-latest-scene="true"/);
    const one=renderToStaticMarkup(<StoryBoard courtNoir state={{...state,matchSeq:6}} inc={inc} tab="people" seen={0} onTab={()=>{}} onScene={()=>{}} ru={false}/>);
    expect(one).toContain('data-scene-count="1"');
    expect(one).not.toContain('data-testid="cw-person-rosa-2"');
  });

  it('offers one real eligible rival without pretending that a meeting has occurred',()=>{
    const html=board('rivals'); expect(html.match(/data-testid="cn-rival-prepare"/g)).toHaveLength(1);
    expect(html).toContain('First meeting');expect(html).not.toContain('Last set');
    expect(board('rivals',false)).not.toContain('cn-rival-prepare');
  });
  it('features actual earned rivalry progress and keeps scouting behind disclosure',()=>{
    const h=board('rivals');
    expect(h).toContain('data-testid="cn-rival-progress"');
    expect(h).toContain('0/4 ways');
    expect(h).toContain('data-testid="cn-rival-scouting"');
    expect(h).not.toContain('data-testid="cn-rival-record"');
  });
  it('awards emphasize earned total and next attainable milestone without fabricating a date',()=>{
    const h=board('feats');
    expect(h).toContain('data-testid="cn-awards-total"');
    expect(h).toContain('data-testid="cn-awards-next"');
    // Before the first title the board shows what is earned, not the whole career still ahead.
    expect(h).not.toContain('data-testid="cn-awards-progress"');
    expect(h).not.toContain('cn-earned-highlight');
    const titled=renderToStaticMarkup(<StoryBoard courtNoir state={{...state,cleared:1}} inc={inc} tab="feats" seen={0} onTab={()=>{}} onScene={()=>{}} ru={false}/>);
    expect(titled).toContain('data-testid="cn-awards-progress"');
  });
  it('album and trophy cabinet focus on a true recorded title and keep undated earned trophies honest',()=>{
    const i={...inc,world:{...inc.world!,seq:10,titles:[['club-0',8,'Inez & Dani',4,2] as const]}};
    const h=renderToStaticMarkup(<Chronicle notebook inc={i} t={x=>x} ru={false}/>);
    expect(h).toContain('data-testid="cn-album-feature"');
    expect(h).toContain('4:2');
    expect(h).toContain('Latest title');
    const cabinet=renderToStaticMarkup(<TitleLog notebook owned={['club-0','medal-glass']} inc={i} t={x=>x} ru={false}/>);
    expect(cabinet).toContain('data-testid="cn-cabinet-focus"');
    expect(cabinet).toContain('Inez &amp; Dani');
    expect(cabinet).toContain('data-testid="cw-undated-title"');
    expect(cabinet).toContain('Match not recorded');
    expect(cabinet).not.toContain('cup-world');
  });
  it('shows memorable achievement art and type in the album, without losing the actual title or rival labels',()=>{
    const i={...inc,world:{...inc.world!,seq:10,titles:[['club-0',8,'Inez & Dani',4,2] as const],moments:[['pair-5:partner_mateo',5] as const,['wins-3:Mia & Leo',4] as const]}};
    const markup=renderToStaticMarkup(<Chronicle notebook inc={i} t={x=>x} ru={false}/>);
    expect(markup).toContain('data-memory-type="Partnership"');
    expect(markup).toContain('cn-album-memories');
    expect(markup).toContain('data-memory-portrait="true"');
    expect(markup).toContain('5 sets with Mateo');
    expect(markup).toContain('data-memory-type="Rival milestone"');
    expect(markup).toContain('data-memory-portrait="true"');
    expect(markup).toContain('3 wins over Mia &amp; Leo');
    expect(renderToStaticMarkup(<Chronicle inc={i} t={x=>x} ru={false}/>)).not.toContain('data-memory-type');
  });
  it('surfaces exact current-kit court reference comparisons without a false win forecast',()=>{
    const h=renderToStaticMarkup(<CareerNumbers notebook state={{...state,matchSeq:10,wins:5,cleared:1}} ru={false} t={x=>x}/>);
    expect(h).toContain('data-testid="cn-stats-growth-glance"');
    expect(h).toContain('Start vs. current kit');
    expect(h).toContain('Reference, not match results');
    expect(h).toContain('data-testid="cn-stats-growth"');
  });
  it('never manufactures a dated award from an empty record',()=>{
    expect(board('feats')).not.toContain('cn-earned-highlight');
    expect(achievements(state,inc,undefined).every(s=>s.earned.length===s.done)).toBe(true);
  });
  it('keeps exact athlete growth accessible but out of the first glance in the new sheet only',()=>{
    const render=(notebook:boolean)=>renderToStaticMarkup(<CareerNumbers notebook={notebook} state={state} ru={false} t={x=>x}/>);
    expect(render(true)).toMatch(/cn-stats-growth[\s\S]*First set to today/);expect(render(false)).not.toContain('cn-stats-growth');
  });
  it('makes the chosen or unique actual next ambition prominent and retains every other choice',()=>{
    const c=careerGoals(state,undefined,inc,undefined,false,undefined,false),list=ambitionChoices(c.sources!);
    const sport=list.find(a=>a.id==='sport')!;
    const markup=(step:HorizonGoal|undefined,chosenInc=inc)=>renderToStaticMarkup(<AmbitionPicker notebook career={careerGoals(state,undefined,chosenInc,undefined,false,undefined,false)} state={state} inc={chosenInc} next={step} act={()=>true} onDone={()=>{}} disabled={false} t={x=>x} ru={false}/>);
    const suggested=markup(sport.goal);
    expect(suggested).toMatch(/data-testid="cn-goal-focus"[^>]*data-spotlight="suggested"/);
    expect(suggested).toContain('Set this goal');
    expect(suggested.match(/data-testid="cw-ambition-sport"/g)).toHaveLength(1);
    expect(suggested).toContain('data-testid="cn-other-goals"');
    expect(suggested).toContain('data-testid="cn-available-goals"');
    expect(suggested.match(/data-testid="cw-ambition-(?!clear)/g)).toHaveLength(list.length);
    const selectedInc={...inc,world:{...inc.world!,ambition:'skill-control' as const}};
    const selected=markup(sport.goal,selectedInc);
    expect(selected).toMatch(/data-testid="cn-goal-focus"[^>]*data-spotlight="chosen"[\s\S]*data-testid="cw-ambition-skill-control"/);
    expect(selected).toContain('data-testid="cw-ambition-clear"');
    const unrelated={...sport.goal!,id:'actual-step',title:['A real next action',''] as const};
    const factual=markup(unrelated);
    expect(factual).toMatch(/data-testid="cn-goal-focus"[^>]*data-spotlight="step"/);
    expect(factual).toContain('A real next action');
    expect(factual).not.toContain('Set this goal');
  });
  it('circuit shows actual club qualification and makes the one legal route prominent',()=>{
    const noop=()=>{};
    const html=renderToStaticMarkup(<WaveX2Career courtNoir playtest state={state} pilotInc={inc} ru={false} t={x=>x} worldPanel={extra=><>{extra.map(e=><div key={e.id}>{e.panel}</div>)}</>} disabled={false} muted={false} onToggleMute={noop} onCollectBank={noop} onStartStudy={noop} onPauseStudy={noop} onCancelStudy={noop} onDismissChapter={noop} onGoPlay={noop} onOpenMatchday={noop}/>);
    expect(html).toContain('data-testid="cn-circuit-progress"');expect(html).toContain('data-testid="cn-circuit-title-pair"');
    expect(html).toContain('data-testid="cn-circuit-matchday"');
    expect(html).not.toContain('data-testid="cn-circuit-prepare-title"');
  });
  it('post-Crown circuit features only the currently due caller, not a waiting future pair',()=>{
    const noop=()=>{}, s={...state,matchSeq:60,cleared:4}, i={...inc,world:{...inc.world!,seq:60,titles:[['club-3',59,'Helena & Marco',4,2] as const]}};
    const html=renderToStaticMarkup(<WaveX2Career courtNoir playtest state={s} pilotInc={i} ru={false} t={x=>x} worldPanel={extra=><>{extra.map(e=><div key={e.id}>{e.panel}</div>)}</>} disabled={false} muted={false} onToggleMute={noop} onCollectBank={noop} onStartStudy={noop} onPauseStudy={noop} onCancelStudy={noop} onDismissChapter={noop} onGoPlay={noop} onOpenMatchday={noop}/>);
    expect(html).toContain('data-testid="cn-circuit-crown"');
    expect(html).toContain('Crown challenger arrives in 1 set');
    expect(html).not.toContain('data-testid="cn-circuit-caller"');
  });
  it('shows the actual due Crown encounter before the active tour in World rivals',()=>{
    // Controlled presentation predicate only; no earned medals or signed carrier claimed.
    const base=createArchiveCareer(1000,'sport-stable'), noop=()=>{};
    const s={...base,matchSeq:75,cleared:4,titles:4,localWins:2,arenaMedals:[...DELTA_ARENA_EVENTS],
      athlete:{...base.athlete,economy:{...base.athlete.economy,ledgerVersion:2 as const}},
      tour:{completed:{styles:0,mastery:0},active:{format:'styles' as const,rounds:[]}}};
    const w={...freshWorldBlock(s),crown:{n:0,from:s.matchSeq,run:0,best:0,met:{}}};
    const i={...inc,world:w}, due=callIntent(s,crownCall(s,w),true)!;
    expect(due.call).toBeDefined();
    const render=(actual:ReturnType<typeof matchIntent>, disabled=false)=>renderToStaticMarkup(<WaveX2Career courtNoir playtest state={s} pilotInc={i} intent={actual} earnedArrivalIntent={actual} ru={false} t={x=>x} worldPanel={extra=><>{extra.map(e=><div key={e.id}>{e.panel}</div>)}</>} disabled={disabled} muted={false} onToggleMute={noop} onCollectBank={noop} onStartStudy={noop} onPauseStudy={noop} onCancelStudy={noop} onDismissChapter={noop} onGoPlay={noop} onOpenMatchday={noop}/>);
    const h=render(due);
    expect(h).toContain('data-testid="cn-circuit-caller"');expect(h).toContain(due.rivalName.replaceAll('&','&amp;'));
    expect(h).toContain('data-testid="cn-circuit-tour-also"');expect(h).toContain('Styles tour also active');
    expect(h).toContain('data-testid="cn-circuit-matchday"');expect(h).not.toContain('data-testid="cn-circuit-tour"');
    expect(render(due,true)).not.toContain('data-testid="cn-circuit-matchday"');
    const tour=render(matchIntent(s,{kind:'cup',event:'glass'},true));
    expect(tour).toContain('data-testid="cn-circuit-tour"');expect(tour).not.toContain('data-testid="cn-circuit-tour-also"');
  });
  it('puts the existing eligible optional Crown Mastery action before alternate opponents without bypassing authority',()=>{
    const noop=()=>{}, s={...state,matchSeq:60,cleared:4}, i={...inc,world:{...inc.world!,seq:60,titles:[['club-3',59,'Helena & Marco',4,2] as const]}};
    const mastery:NonNullable<ComponentProps<typeof WaveX2Career>['afterCrownMastery']>={id:'mastery:Bruno & Alba',kind:'mastery',title:'Crown Mastery · 1/2',detail:'Next: Bruno & Alba on court',label:'Prepare · Defence',act:noop};
    const render=(disabled:boolean,courtNoir=true)=>renderToStaticMarkup(<WaveX2Career courtNoir={courtNoir} playtest state={s} pilotInc={i} ru={false} t={x=>x} worldPanel={extra=><>{extra.map(e=><div key={e.id}>{e.panel}</div>)}</>} afterCrownMastery={mastery} crownMasteryPanel={<div>Existing challenge details</div>} disabled={disabled} muted={false} onToggleMute={noop} onCollectBank={noop} onStartStudy={noop} onPauseStudy={noop} onCancelStudy={noop} onDismissChapter={noop} onGoPlay={noop} onOpenMatchday={noop}/>);
    const h=render(false);
    expect(h).toMatch(/data-testid="cn-crown-mastery-focus"[\s\S]*Crown Mastery · 1\/2[\s\S]*Prepare · Defence[\s\S]*Choose opponents/);
    expect(h).toContain('Existing challenge details');
    expect(render(true)).not.toContain('cn-crown-mastery-focus');
    expect(render(false,false)).not.toContain('cn-crown-mastery-focus');
  });
  it('presents the actual personal world rank and a truthful locked season goal',()=>{
    const s={...state,cleared:4};
    const league={titles:{},history:[],access:{},can:[],road:{defended:0,gate:{tier:'open' as const,need:3}},asks:{open:'Win 3 more sets for your Crown'}};
    const rank={ranking:[{id:'a',name:'Ahmed & Marta',points:90},{id:'you',name:'You',points:0}]} as unknown as NonNullable<ComponentProps<typeof LongTermProvider>['value']>['startRank'];
    const html=renderToStaticMarkup(<LongTermProvider value={{active:true,crowned:true,rating:70,weekSets:0,actualCompetitionWorld:true,startRank:rank}}><TourBoard courtNoir state={s} inc={inc} season={league} act={()=>true} t={x=>x} ru={false}/></LongTermProvider>);
    expect(html).toContain('data-testid="cn-world-rank"');
    expect(html).toContain('World ranking');
    expect(html).toContain('data-testid="cn-world-rank-context"');
    expect(html).toContain('data-testid="cn-season-menu"');
    expect(html).toContain('data-testid="cn-season-trophy"');
    expect(html).toContain('Championship road');
    expect(html).toContain('data-testid="cn-selected-title-points"');
    expect(html).toContain('data-testid="cn-season-menu"');
    expect(html).not.toContain('cn-road-points');
    expect(html).toContain('Win 3 more sets for your Crown');
    expect(html).not.toContain('data-testid="cw-tour-go"');
    expect(html).toContain('data-testid="cn-standings"');
  });
  it('shows only a recorded earned title and actual score, without inventing a title for an empty career',()=>{
    const noop=()=>{};
    const render=(s:typeof state,i:typeof inc)=>renderToStaticMarkup(<WaveX2Career courtNoir playtest state={s} pilotInc={i} ru={false} t={x=>x} worldPanel={extra=><>{extra.map(e=><div key={e.id}>{e.panel}</div>)}</>} disabled={false} muted={false} onToggleMute={noop} onCollectBank={noop} onStartStudy={noop} onPauseStudy={noop} onCancelStudy={noop} onDismissChapter={noop} onGoPlay={noop}/>);
    const empty=render(state,inc); expect(empty).not.toContain('cn-record-title');expect(empty).toContain('First set ahead');
    const earned={...inc,world:{...inc.world!,seq:10,titles:[['club-0',8,'Inez & Dani',4,2] as const]}};
    const html=render({...state,matchSeq:10,wins:5,cleared:1},earned);
    expect(html).toContain('data-testid="cn-record-title"');
    expect(html).toContain('Latest recorded title');
    expect(html).toContain('Set 8');
    expect(html).toContain('4–2');
    expect(html).not.toContain('club-1');
  });
  it('People & Rivals wave (S53-54): highlights unread relationship scene with bond pips and enriches Rivals with style pill, star micro-key & Other pairs stars without changing RU',()=>{
    const progress={...state,matchSeq:6,cleared:2};
    const peopleHtml=renderToStaticMarkup(<StoryBoard courtNoir state={progress} inc={inc} tab="people" seen={0} onTab={()=>{}} onScene={()=>{}} ru={false}/>);
    expect(peopleHtml).toContain('data-spotlight-scene="true"');
    expect(peopleHtml).toContain('New scene ready');
    expect(peopleHtml.match(/data-primary-scene="true"/g)).toHaveLength(1);
    expect(peopleHtml).toContain('cn-contacts-list');
    expect(peopleHtml).toContain('cn-person-pips');
    expect(peopleHtml).toContain('cn-person-meter');
    expect(peopleHtml).toContain('Town baker');
    expect(peopleHtml).toContain('Later clubs · 1 contact');
    const peopleRu=renderToStaticMarkup(<StoryBoard courtNoir state={progress} inc={inc} tab="people" seen={0} onTab={()=>{}} onScene={()=>{}} ru={true}/>);
    expect(peopleRu).not.toContain('data-spotlight-scene');
    expect(peopleRu).not.toContain('Town baker');
    const rivalsHtml=board('rivals');
    // Each way to beat the pair is named under its own mark, with the words used on Matchday.
    for (const way of ['Standard','Aggression','Defence','4:0']) expect(rivalsHtml).toContain(`<span>${way}</span>`);
    const rivalsLegacy=board('rivals',false);
    expect(rivalsLegacy).not.toContain('Beat them');
  });
});

it('scopes the new story dialog to English Court Noir, retaining one line and Next/Skip elsewhere',()=> {
  const render = (courtNoir:boolean,ru:boolean) => renderToStaticMarkup(<StoryScene courtNoir={courtNoir} ru={ru} inc={inc} scene={0} onClose={()=>{}}/>);
  for (const html of [render(false,false),render(true,true)]) {
    expect(html).not.toContain('data-cn-story');
    expect(html).not.toContain('cw-scene-dialogue');
    expect(html).toContain('cw-scene-line');
    expect(html).toContain('cw-scene-next');
    expect(html).toContain('cw-scene-close');
  }
  expect(render(true,false)).toContain('data-cn-story="true"');
  expect(render(true,false)).toContain('cw-scene-dialogue');
});

describe('Passive awards and sporting memories',()=>{
  it('keeps prospective milestone totals fixed and never requires a deliberate setback',()=>{
    const early=achievements(state,inc,undefined);
    const lateInc={...inc,world:{...inc.world!,seq:8,rivals:{'Rafa & Bea':{first:[4,0,0,2] as const,last:[8,1,2,0] as const,best:[8,1,2,0] as const,worst:[4,0,0,2] as const,run:1,broke:[8,4] as const,plans:{}}},moments:[['gap-3',8] as const,['lead:Rafa & Bea',8] as const,['skill-long',8] as const]}};
    const later=achievements({...state,matchSeq:8},lateInc,undefined);
    for (const set of [early,later]) {
      expect(set.flatMap(x=>x.next).every(x=>!(/^(revenge|settled|lead|mirror|comeback|marathon)-/.test(x.id)))).toBe(true);
      expect(set.every(x=>x.earned.length===x.done)).toBe(true);
    }
    expect(early.map(x=>x.total)).toEqual(later.map(x=>x.total));
    const memories=later.flatMap(x=>x.memories);
    expect(memories.map(x=>x.id)).toEqual(expect.arrayContaining(['revenge-2-1','revenge-4-1','lead-1','comeback-1','mirror-1','marathon-1']));
    expect(memories.every(x=>x.done && x.seq===8 && !x.goal)).toBe(true);
    expect(later.flatMap(x=>x.earned).find(x=>x.id==='clean-1')?.title[0]).not.toContain('4:0');
    expect(early.flatMap(x=>x.next).find(x=>x.id==='clean-1')?.title[0]).not.toContain('4:0');
  });
});
