import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { stageSetup } from '../livePractice/careerSetup';
import { CourtContactReview } from './CourtContactReview';
import { describe, expect, it } from 'vitest';
import type { PracticeEvent } from '../livePractice/simulation';
import { courtContactClips } from './courtContactClips';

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

  it('keeps net and glass shortcuts even if they occurred in the same scored point', () => {
    const clips = courtContactClips([{events:[glass,returned,volley]}]);
    expect(clips.map(({kind,point,focus})=>[kind,point,focus])).toEqual([['glass',1,1],['net',1,2]]);
  });
});

function junk(): PracticeEvent { return {...volley, action:'smash'}; }
