import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { createDelta, prepareDeltaMatch, settleDeltaMatch } from '../w19/deltaEngine';
import { freshInc } from '../incrementalV02/state';
import { chooseLesson, freshWorldBlock, settleWorld } from './model';
import { ResultWorld } from './CareerWorld';

function completion() {
  // Exercise the existing settlement/lesson authority to create a real
  // deterministic unit-test receipt, not a display fixture with fabricated marks.
  for (let seed=1000; seed<1006; seed++) {
    const d=createDelta(seed);
    const chosen=chooseLesson(d,freshWorldBlock(d),'tide-1',0)!;
    const state=settleDeltaMatch(prepareDeltaMatch(d,false,'patient_defense'),'patient_defense');
    const world=settleWorld({delta:state},chosen,0);
    if (world.lessons.some(([id])=>id==='tide-1'))return {state,inc:{...freshInc(state),world}};
  }
  throw new Error('Expected an ordinary canonical Defence win in the test seeds');
}

it('moves a real current ordinary lesson completion into the visible result and keeps the quote in Details',()=>{
  const {state,inc}=completion();
  const before=structuredClone({state,inc});
  const visible=renderToStaticMarkup(<ResultWorld part="advice" state={state} inc={inc} ru={false}/>);
  expect(visible.match(/data-testid="cw-result-lesson-recognition"/g)).toHaveLength(1);
  expect(visible).toContain('Elena · Lesson complete');
  expect(visible).toContain('Patience first');
  expect(visible).toContain('Elena, 1 of 6 lessons');
  expect(visible).not.toContain('data-testid="cw-result-lesson"');
  const details=renderToStaticMarkup(<ResultWorld part="rest" state={state} inc={inc} ru={false}/>);
  expect(details).toContain('data-testid="cw-result-lesson"');
  expect(details).toContain('You let them miss.');
  expect(details).not.toContain('cw-result-lesson-recognition');
  expect({state,inc}).toEqual(before);
});

it('does not surface a lesson for a prior result, uncertain current record, title or historical Russian path',()=>{
  const {state,inc}=completion();
  const draw=(s=state,i=inc,ru=false)=>renderToStaticMarkup(<ResultWorld part="advice" state={s} inc={i} ru={ru}/>);
  const stale={...inc,world:{...inc.world,lessons:[]}};
  expect(draw(state, stale)).not.toContain('cw-result-lesson-recognition');
  expect(draw({...state,matchSeq:state.matchSeq+1})).not.toContain('cw-result-lesson-recognition');
  expect(draw({...state,last:null})).not.toContain('cw-result-lesson-recognition');
  expect(draw({...state,last:{...state.last!,champion:true}})).not.toContain('cw-result-lesson-recognition');
  expect(draw(state,inc,true)).not.toContain('cw-result-lesson-recognition');
  expect(renderToStaticMarkup(<ResultWorld part="rest" state={state} inc={inc} ru/>)).toContain('cw-result-lesson');
});
