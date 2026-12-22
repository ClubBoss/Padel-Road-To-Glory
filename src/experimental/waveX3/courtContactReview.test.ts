import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { stageSetup } from '../livePractice/careerSetup';
import { CourtContactReview } from './CourtContactReview';
import { describe, expect, it } from 'vitest';
import { PracticePoint, RACKET_CONVERGENCE_V1, type PracticeEvent } from '../livePractice/simulation';
import { physicalBuildsV1 } from '../livePractice/physicalV1';
import { partnerWarmupReturn, partnerWarmupServe } from '../livePractice/partnerWarmup';
import { complementaryPracticeRole, courtContactClips } from './courtContactClips';

const glass: PracticeEvent = { kind:'surface', tick:6, x:-2, y:1.2, z:9.96, team:'near', surface:'glass', wall:'rear_near' };
const returned: Extract<PracticeEvent,{kind:'stroke'}> = { kind:'stroke', tick:9, x:-2, y:1.1, z:8, actor:'mateo',
  action:'backhand', reach:0.7, offGlass:true, speed:18, stretch:0.2, incoming:12 };
const volley: Extract<PracticeEvent,{kind:'stroke'}> = { ...returned, tick:12, x:1, z:-2, actor:'mia', action:'volley_fh', offGlass:false };
const floor: PracticeEvent = {kind:'surface', tick:4, x:-1.8, y:0, z:8, team:'near', surface:'floor'};
const unrelated: PracticeEvent = {kind:'coverage', tick:7, target:{x:0,z:0}, chaser:'mateo', cover:'alex'};

describe('verified Result court contact review', () => {
  it('keeps actual distinct contexts and chronology, without invented trajectory frames', () => {
    const clips = courtContactClips([{events:[floor,glass,unrelated,returned]},{events:[volley]}]);
    expect(clips.map(({kind,point})=>[kind,point])).toEqual([['glass',1],['net',2]]);
    expect(clips[0]?.steps.map(({tick})=>tick)).toEqual([4,6,9]);
    expect(clips[0]?.steps[2]).toBe(returned);
    expect(clips[1]?.steps[0]).toBe(volley);
  });

  it('does not present glass without a following glass return, or a distant volley as net play', () => {
    expect(courtContactClips([{events:[glass,{...volley,z:-7}]}])).toEqual([]);
    expect(courtContactClips([{events:[returned,junk()]}])).toEqual([]);
    expect(courtContactClips([{events:[glass, {...returned, x:NaN}]}])).toEqual([]);
  });

  it('names the real opposing pair rather than the engine actor slot', () => {
    const setup={...stageSetup('early').setup,rivalName:'Bruno & Alba'};
    const clips=courtContactClips([{events:[volley]}]);
    const html=renderToStaticMarkup(createElement(CourtContactReview,{setup,clips,t:(en:string)=>en}));
    expect(html).toContain('Bruno · Forehand volley');
    expect(html).not.toContain('Mia ·');
  });

  it('only offers a standard drill when invited by the eligible Result, for the selected contact type', () => {
    const setup=stageSetup('early').setup;
    const glassClips=courtContactClips([{events:[glass,returned]}]);
    const netClips=courtContactClips([{events:[volley]}]);
    const onPractice=()=>{};
    const en=(text:string)=>text;
    const ru=(_text:string, local:string)=>local;
    const render=(clips:typeof glassClips,t:(english:string,russian:string)=>string,onPracticeAction?:typeof onPractice)=>
      renderToStaticMarkup(createElement(CourtContactReview,{setup,clips,t,onPractice:onPracticeAction}));
    expect(render(glassClips,en)).not.toContain('result-contact-practice');
    expect(render(glassClips,en,onPractice)).toContain('Practice a return off glass');
    expect(render(netClips,en,onPractice)).toContain('Practice a volley');
    expect(render(netClips,en,onPractice)).toContain('Standard drill, no rewards');
    expect(render(netClips,ru,onPractice)).toContain('Потренировать удар с лёта');
    expect(render([],en,onPractice)).not.toContain('result-contact-practice');
  });

  it('prefers the latest own-pair net volley over a newer opponent volley', () => {
    const played={...volley,actor:'mateo' as const,z:2,tick:22};
    const newer={...volley,tick:33};
    const clips=courtContactClips([{events:[played]},{events:[newer]}]);
    expect(clips.map(({kind,point,steps})=>[kind,point,steps[0]])).toEqual([['net',1,played]]);
  });

  it('samples each selected scored point once and shows both athletes and an explicit manual request', () => {
    const setup=stageSetup('early').setup;
    const manual={...returned,actor:'alex' as const,requested:'pressure' as const,resolved:'placed' as const};
    const calls:Array<{point:number;ticks:readonly number[]}>=[];
    const poses={alex:{x:-2.4,z:7.4},mateo:{x:1.5,z:2.7}};
    const clips=courtContactClips([{events:[glass,manual,volley]}],(point,ticks)=>{
      calls.push({point,ticks});
      return new Map([[manual.tick,poses]]);
    });
    expect(calls).toEqual([{point:0,ticks:[6,9,12]}]);
    const html=renderToStaticMarkup(createElement(CourtContactReview,{setup,clips,t:(en:string)=>en}));
    expect(html).toContain('data-testid="result-court-position-alex" transform="translate(-2.4 7.4)"');
    expect(html).toContain('data-testid="result-court-position-mateo" transform="translate(1.5 2.7)"');
    expect(html).toContain('Placement · Backhand');
    expect(html).toContain('Pressure');
    const auto=renderToStaticMarkup(createElement(CourtContactReview,{setup,t:(en:string)=>en,
      clips:courtContactClips([{events:[glass,returned]}])}));
    expect(auto).not.toContain('result-court-manual-gesture');
    expect(auto).not.toContain('result-court-position-alex');
  });

  it('offers the opposite role only from observed near returns, beside the ordinary drill', () => {
    const setup=stageSetup('intermediate').setup;
    const positions={alex:{x:-2.4,z:7.4},mateo:{x:1.5,z:2.7}};
    const show=(actor:'alex'|'mateo'|'mia',eligible=true)=>{
      const clip=courtContactClips([{events:[glass,{...returned,actor}]}],()=>new Map([[returned.tick,positions]]));
      return renderToStaticMarkup(createElement(CourtContactReview,{setup,clips:clip,t:(en:string)=>en,
        onPractice:()=>{},onPairPractice:eligible?()=>{}:undefined}));
    };
    expect(show('alex')).toContain('data-testid="result-contact-pair-practice" data-role="cover"');
    expect(show('mateo')).toContain('data-testid="result-contact-pair-practice" data-role="return"');
    expect(show('mia')).not.toContain('result-contact-pair-practice');
    expect(show('alex',false)).not.toContain('result-contact-pair-practice');
    expect(show('alex',false)).toContain('result-contact-practice');
    expect(complementaryPracticeRole({...returned,actor:'alex',incoming:0})).toBeUndefined();
  });

  it('the stock complementary drills exchange the actual legal receiver without career builds', () => {
    const fixture=stageSetup('intermediate');
    const received=(['return','cover'] as const).map(role=>{
      const point=new PracticePoint('serve',16,fixture.setup.styles,physicalBuildsV1(fixture.setup),'near',
        partnerWarmupServe(role),RACKET_CONVERGENCE_V1);
      while (!point.result && point.tick<1200) point.step(null);
      return partnerWarmupReturn(point.events);
    });
    expect(received).toEqual(['alex','mateo']);
  });

  it('keeps net and glass shortcuts even if they occurred in the same scored point', () => {
    const clips = courtContactClips([{events:[glass,returned,volley]}]);
    expect(clips.map(({kind,point,focus})=>[kind,point,focus])).toEqual([['glass',1,1],['net',1,2]]);
  });
});

function junk(): PracticeEvent { return {...volley, action:'smash'}; }

it('shows truthful named technique, actual contact speed and immediate reply on the replay card',()=>{
  const setup={...stageSetup('early').setup,techniqueLoadoutV1:{profile:'ordinary-techniques-v1' as const,active:[{id:'glass_counter' as const,tier:1 as const}]}};
  const played={...returned,actor:'alex' as const,technique:'glass_counter' as const};
  const clips=courtContactClips([{events:[played,{...floor,team:'far',tick:10},volley]}],undefined,true,setup,false);
  const html=renderToStaticMarkup(createElement(CourtContactReview,{setup,clips,t:(en:string)=>en}));
  expect(html).toContain('court-clip-counter');
  expect(html).toContain('data-technique="glass_counter"');
  expect(html).toContain('Counter');
  expect(html).toContain('18 m/s');
  expect(html).toContain('Reply:');
  expect(html).not.toContain('result-contact-practice');
  expect(html).not.toContain('Point won');
});
