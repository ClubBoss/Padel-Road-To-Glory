import {renderToStaticMarkup} from 'react-dom/server';
import {describe,expect,it} from 'vitest';
import {PracticeHub} from './PracticeHub';
import type {LearningProgress} from './practiceLearningMap';

const render=(progress:LearningProgress)=>renderToStaticMarkup(<PracticeHub stars={[]} pairs={[]} onShot={()=>{}} learning={{control:'manual',progress,onStage:()=>{},onDemo:()=>{}}}/>);
describe('DEV Practice map completion presentation',()=>{
  it('labels the actual completed skill as Mastered, with a replay rather than a new star',()=>{
    const html=render({glass:[1,2,3]});
    expect(html).toContain('Mastered · Replay');
    expect(html).toContain('Back glass, 3 of 3 stages, Mastered, replay Tutorial');
    expect(html).toContain('Continue');
  });
  it('all finished skills keep Practice again, not misleading Continue',()=>{
    const html=render({glass:[1,2,3],lob:[1,2,3],volley:[1,2,3],smash:[1,2,3]});
    expect(html).toContain('Practice again');
    expect(html).not.toContain('>Continue<');
    expect(html.match(/Mastered · Replay/g)).toHaveLength(4);
  });
});
