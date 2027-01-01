import {renderToStaticMarkup} from 'react-dom/server';
import {describe,expect,it} from 'vitest';
import {PracticeHub} from './PracticeHub';
import type {LearningProgress} from './practiceLearningMap';

const render=(progress:LearningProgress,control:'auto'|'manual'='manual',recommended?:'glass'|'volley'|'lob'|'smash')=>
  renderToStaticMarkup(<PracticeHub stars={[]} pairs={[]} recommended={recommended} onShot={()=>{}} learning={{control,progress,onStage:()=>{},onDemo:()=>{}}}/>);

describe('DEV Practice map completion presentation',()=>{
  it('opens with clear entry, coach personality, 0/12 counter, and stage goal preview',()=>{
    const html=render({},'manual','lob');
    expect(html).toContain('Academy · Coach Elena');
    expect(html).toContain('0</b>/12');
    expect(html).toContain('Stage 1 · Tutorial');
    expect(html).toContain('For next pair');
    expect(html).toContain('Continue');
  });
  it('shows visual target-zone preview and concrete goal for Challenge and Master',()=>{
    const challenge=render({glass:[1]});
    expect(challenge).toContain('Stage 2 · Challenge');
    expect(challenge).toContain('Rival contact: back half');
    expect(challenge).toContain('Rival zone');
    const master=render({glass:[1,2]});
    expect(master).toContain('Stage 3 · Master');
    expect(master).toContain('Rival contact: back-left zone');
  });
  it('labels the actual completed skill as Mastered, with a replay rather than a new star',()=>{
    const html=render({glass:[1,2,3]});
    expect(html).toContain('Mastered · Replay');
    expect(html).toContain('Back glass, 3 of 3 stages, Mastered, replay Tutorial');
    expect(html).toContain('3</b>/12');
    expect(html).toContain('Continue');
  });
  it('all finished skills keep Practice again, not misleading Continue',()=>{
    const html=render({glass:[1,2,3],lob:[1,2,3],volley:[1,2,3],smash:[1,2,3]});
    expect(html).toContain('Practice again');
    expect(html).toContain('12</b>/12');
    expect(html).not.toContain('>Continue<');
    expect(html.match(/Mastered · Replay/g)).toHaveLength(4);
  });
  it('keeps Auto path honest as demonstration only with no mastery stars',()=>{
    const html=render({},'auto');
    expect(html).toContain('Watch Auto');
    expect(html).toContain('Demonstration only');
    expect(html).toContain('No mastery star');
    expect(html).not.toContain('ph-learning-skills');
  });
});