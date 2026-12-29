import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { WaveX2Career } from './WaveX2Career';
import { initializeFunctionalWorld } from '../v10d/career';
import { createDelta } from '../w19/deltaEngine';
import { freshInc } from '../incrementalV02/state';
import { freshWorldBlock } from '../careerWorld/model';
const base=initializeFunctionalWorld(createDelta(0));
const noop=()=>{};
const view=(state:typeof base)=>renderToStaticMarkup(<WaveX2Career courtNoir playtest state={state} pilotInc={{...freshInc(state),world:freshWorldBlock(state)}} ru={false} t={x=>x} worldPanel={extra=><>{extra.map(e=><div key={e.id}>{e.panel}</div>)}</>} disabled={false} muted={false} onToggleMute={noop} onCollectBank={noop} onStartStudy={noop} onPauseStudy={noop} onCancelStudy={noop} onDismissChapter={noop} onGoPlay={noop}/>);
describe('Archive record summary',()=>{
  it('shows earned match totals and no invented milestone before a title',()=>{
    const html=view({...base,matchSeq:2,wins:1});
    expect(html).toContain('Your match record');
    expect(html).toContain('<dt>Sets played</dt><dd>2</dd>');
    expect(html).toContain('<dt>Won–lost</dt><dd>1–1</dd>');
    expect(html).toContain('<dt>Club titles</dt><dd>0/4</dd>');
    expect(html).not.toContain('data-testid="cn-record-title"');
    expect(view(base)).toContain('First set ahead');
  });
});
