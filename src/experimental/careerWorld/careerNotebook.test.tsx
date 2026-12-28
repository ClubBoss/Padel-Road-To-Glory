import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { initializeFunctionalWorld } from '../v10d/career';
import { createDelta } from '../w19/deltaEngine';
import { freshCareerBlock } from '../careerReputation/model';
import { freshInc } from '../incrementalV02/state';
import { freshWorldBlock } from './model';
import { StoryBoard, chapterRailOffset } from './StoryBoard';
import { CareerNumbers } from './Numbers';
import { achievements } from './achievements';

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
  it('shows all and only the earned scenes, with one-scene rows able to stay in one line',()=>{
    const progress={...state,matchSeq:50};
    const html=renderToStaticMarkup(<StoryBoard courtNoir state={progress} inc={inc} tab="people" seen={0} onTab={()=>{}} onScene={()=>{}} ru={false}/>);
    expect(html).toContain('data-scene-count="2"');
    expect(html).toContain('data-testid="cw-person-rosa-1"');
    expect(html).toContain('data-testid="cw-person-rosa-2"');
    expect(html).not.toContain('data-testid="cw-person-rosa-3"');
    const one=renderToStaticMarkup(<StoryBoard courtNoir state={{...state,matchSeq:6}} inc={inc} tab="people" seen={0} onTab={()=>{}} onScene={()=>{}} ru={false}/>);
    expect(one).toContain('data-scene-count="1"');
    expect(one).not.toContain('data-testid="cw-person-rosa-2"');
  });

  it('offers one real eligible rival without pretending that a meeting has occurred',()=>{
    const html=board('rivals'); expect(html.match(/data-testid="cn-rival-prepare"/g)).toHaveLength(1);
    expect(html).toContain('First meeting');expect(html).not.toContain('Last set');
    expect(board('rivals',false)).not.toContain('cn-rival-prepare');
  });
  it('never manufactures a dated award from an empty record',()=>{
    expect(board('feats')).not.toContain('cn-earned-highlight');
    expect(achievements(state,inc,undefined).every(s=>s.earned.length===s.done)).toBe(true);
  });
  it('keeps exact athlete growth accessible but out of the first glance in the new sheet only',()=>{
    const render=(notebook:boolean)=>renderToStaticMarkup(<CareerNumbers notebook={notebook} state={state} ru={false} t={x=>x}/>);
    expect(render(true)).toMatch(/cn-stats-growth[\s\S]*First set to today/);expect(render(false)).not.toContain('cn-stats-growth');
  });
});
