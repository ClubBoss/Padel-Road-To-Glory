import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createDelta } from '../w19/deltaEngine';
import { freshCareerBlock } from '../careerReputation/model';
import { freshInc } from '../incrementalV02/state';
import { freshWorldBlock } from './model';
import { CrownMasteryCard } from '../livingWorld7/CrownMasteryCard';
import { CROWN_SERIES_RIVALS } from '../livingWorld7/postCrownSeries';
import { CareerRoad } from './CareerRoad';
import { GoalBar } from '../livingHome/LivingHome';
import { CareerGoal, HomeGoals } from './CareerWorld';
import { StoryBoard } from './StoryBoard';
import type { HorizonGoal } from '../waveX2/careerHorizonPlan';

const t = (en: string, _ru: string) => en;
const tRu = (_en: string, ru: string) => ru;

const makeState = (patch: Partial<ReturnType<typeof createDelta>> = {}) => {
  const state = { ...createDelta(0), ...patch };
  const inc = { ...freshInc(state), career: freshCareerBlock(), world: freshWorldBlock(state) };
  return { state, inc };
};

describe('Court Noir Career World convergence', () => {
  it('renders the actual club and chapter in the English Court Noir road only', () => {
    const { state, inc } = makeState();
    const enHtml = renderToStaticMarkup(
      <CareerRoad courtNoir state={state} inc={inc} seen={0} onScene={() => {}} onRivals={() => {}} ru={false} />,
    );
    const ruHtml = renderToStaticMarkup(
      <CareerRoad courtNoir state={state} inc={inc} seen={0} onScene={() => {}} onRivals={() => {}} ru={true} />,
    );
    expect(enHtml).toContain('data-testid="cw-road-stage"');
    expect(enHtml).toContain('Municipal Club');
    expect(enHtml).toContain('Ch. 1/12');
    expect(enHtml).toContain('cn-career-map-caption');
    expect(ruHtml).not.toContain('cw-road-stage');
    const legacy = renderToStaticMarkup(<CareerRoad state={state} inc={inc} seen={0} onScene={() => {}} onRivals={() => {}} />);
    expect(legacy).not.toContain('cw-road-stage');
  });

  it('labels the actual preparation destination rather than promising a match start', () => {
    const { state, inc } = makeState();
    const titleGoal: HorizonGoal = {
      id: 'club-title',
      term: 'season',
      route: 'match',
      title: ['Win the Municipal Club title set', 'Выиграйте титульный сет'],
      choice: { kind: 'title' },
      have: 2,
      need: 3,
    };
    const enHtml = renderToStaticMarkup(
      <CareerGoal courtNoir state={state} inc={inc} next={titleGoal} onNext={() => {}} t={t} ru={false} />,
    );
    const ruHtml = renderToStaticMarkup(
      <CareerGoal courtNoir state={state} inc={inc} next={titleGoal} onNext={() => {}} t={tRu} ru={true} />,
    );
    expect(enHtml).toContain('Prepare title set');
    const legacy = renderToStaticMarkup(<CareerGoal state={state} inc={inc} next={titleGoal} onNext={() => {}} t={t} ru={false} />);
    expect(legacy).not.toContain('Prepare title set');
    expect(legacy).toMatch(/>Go<\/button>/);
    expect(ruHtml).toContain('Вперёд');
  });

  it('uses actual destination for development or case routes', () => {
    const { state, inc } = makeState();
    const goal: HorizonGoal = {id:'development',term:'season',route:'athlete',title:['Develop your athlete',''],have:0,need:1,panel:'spend'};
    const html = (next:HorizonGoal) => renderToStaticMarkup(<CareerGoal courtNoir state={state} inc={inc} next={next} onNext={() => {}} t={t} ru={false} />);
    expect(html(goal)).toContain('Home gym');
    expect(html({...goal,route:'gear',earnedCase:true})).toContain('Open case');
    expect(html({...goal,panel:'drill'})).toContain('Training');
  });
  it('keeps all 16 achievement shelves accessible while separating unstarted shelves once progress exists', () => {
    const { state, inc } = makeState({ matchSeq: 3, wins: 2, cleared: 1 });
    const html = renderToStaticMarkup(
      <StoryBoard courtNoir state={state} inc={inc} seen={1} tab="feats" onTab={() => {}} onScene={() => {}} ru={false} />,
    );
    expect(html.match(/data-testid="cw-shelf-/g)?.length).toBe(16);
    expect(html).toContain('data-testid="cw-shelves-unstarted"');
    const legacy=renderToStaticMarkup(<StoryBoard state={state} inc={inc} seen={1} tab="feats" onTab={() => {}} onScene={() => {}} ru={false} />);
    expect(legacy.match(/data-testid="cw-shelf-/g)?.length).toBe(16);
    expect(legacy).not.toContain('cw-shelves-unstarted');
  });
});

it('makes relationship goals readable and only offers actually earned scenes in English Court Noir', () => {
  const { state, inc } = makeState();
  const screen = (courtNoir: boolean, ru: boolean) => renderToStaticMarkup(<StoryBoard courtNoir={courtNoir} state={state} inc={inc} seen={0} tab="people" onTab={() => {}} onScene={() => {}} ru={ru} />);
  expect(screen(true, false)).toContain('Wins vs Nora &amp; Sam');
  expect(screen(true, false)).toContain('Later clubs');
  expect(screen(true, false)).not.toContain('data-testid="cw-person-nora-1"');
  expect(screen(false, false)).not.toContain('Later clubs');
  expect(screen(true, true)).not.toContain('Later clubs');
});

it('names both genuine Crown challenge pairs before enrollment without granting either victory', () => {
  const html = (notebook:boolean, ru:boolean, available:boolean) => renderToStaticMarkup(<CrownMasteryCard notebook={notebook} ru={ru} t={ru?tRu:t} available={available} start={()=>{}} prepare={()=>{}} />);
  const offered=html(true,false,true);
  for(const rival of CROWN_SERIES_RIVALS) expect(offered).toContain(rival.replace('&','&amp;'));
  expect(offered).not.toContain('crown-mastery-prepare');
  expect(offered.match(/No extra rewards or tournament entry/g)).toHaveLength(1);
  expect(html(true,false,false)).toContain('disabled');
  expect(html(true,true,true)).not.toContain('Challenge opponents');
  expect(html(false,false,true)).not.toContain('Challenge opponents');
});


it('omits an empty progress bar for a due Crown encounter, not for a real multi-set goal',()=>{
 const {state,inc}=makeState({cleared:4,matchSeq:35});
 const call:HorizonGoal={id:'crown-before-tour',term:'season',route:'match',title:['Crown set: Yago & Nerea',''],choice:{kind:'call'},pair:'Yago & Nerea',have:0,need:1};
 const variants=(goal:HorizonGoal)=>[
  renderToStaticMarkup(<GoalBar goal={goal} onOpen={()=>{}}/>),
  renderToStaticMarkup(<CareerGoal courtNoir state={state} inc={inc} next={goal} onNext={()=>{}} t={t} ru={false}/>),
  renderToStaticMarkup(<HomeGoals noir career={{goals:[goal]}} state={state} inc={inc} routes={{choose:()=>{}}} t={t} ru={false}/>),
 ];
 const [activity,career,home]=variants(call);
 for(const html of [activity,career,home]){expect(html).toContain('Crown set: Yago &amp; Nerea');expect(html).not.toContain('cw-bar');expect(html).not.toContain('0 of 1');}
 expect(activity).not.toContain('<u>');
 const [activityReal,careerReal,homeReal]=variants({...call,id:'crown-world',have:1,need:3});
 expect(activityReal).toContain('<u>'); expect(careerReal).toContain('cw-bar'); expect(homeReal).toContain('cw-bar');
});
