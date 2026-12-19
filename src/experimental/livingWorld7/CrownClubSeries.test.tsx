import {renderToStaticMarkup} from 'react-dom/server';
import {expect,it} from 'vitest';
import {createArchiveCareer} from '../v10g/sportFirst';
import {CrownClubSeries} from './CrownClubSeries';
import {crownSeriesEnabled,startCrownSeries,CROWN_SERIES_RIVALS,nextCrownSeriesPair,playCrownSeriesRound} from './postCrownSeries';

it('makes an intentional ordered series playable with stock opponents and no extra grants',()=>{
  expect(crownSeriesEnabled('/playtest','?clubSeries1=1')).toBe(true);
  for (const q of ['', '?clubSeries1=0','?clubSeries1=1&clubSeries1=1','?clubSeries1=1&offline=1',
      '?clubSeries1=1&seed=5']) expect(crownSeriesEnabled('/playtest',q)).toBe(false);
  expect(crownSeriesEnabled('/convergence/cup','?clubSeries1=1')).toBe(false);
  const state={...createArchiveCareer(1000,'sport-stable'),cleared:4,titles:4,wins:4,matchSeq:10};
  const [first,second]=CROWN_SERIES_RIVALS;
  const book=startCrownSeries(state,undefined,first!,1)!;
  const noop=()=>{};
  const render=(controls:Parameters<typeof CrownClubSeries>[0]['controls'])=>renderToStaticMarkup(
    <CrownClubSeries state={state} controls={controls} t={en=>en} ru={false} busy={false}/>);
  const offers = render({start:noop,play:noop,cancel:noop});
  expect(offers).toContain('wx-crown-series-start-0');
  expect(offers).toContain('Two ordinary Quick sets against different pairs');
  expect(offers).not.toContain('Live season is complete');
  expect(render({book,start:noop,play:noop,cancel:noop})).toContain(`Play Quick set vs ${first!.replace('&','&amp;')}`);
  const leg=playCrownSeriesRound(state,book,1,first!,'balanced')!;
  const html=render({book:leg.book,start:noop,play:noop,cancel:noop});
  expect(html).toContain(`Play Quick set vs ${second!.replace('&','&amp;')}`);
  expect(html).not.toContain('wx-crown-series-terminal');
});

it('offers stock training and equipment only once an active round exists and restores its selected tactic',()=>{
  const state={...createArchiveCareer(1000,'sport-stable'),cleared:4,titles:4,wins:4,matchSeq:10};
  const book=startCrownSeries(state,undefined,CROWN_SERIES_RIVALS[0]!,3);
  const noop=()=>{};
  const html=(active:typeof book,busy=false)=>renderToStaticMarkup(<CrownClubSeries state={state} ru={false} t={x=>x} busy={busy}
    controls={{book:active,start:noop,play:noop,cancel:noop,preparation:{plan:'net_pressure',open:noop}}}/>);
  expect(html(book)).toContain('data-testid="wx-crown-series-training"');
  expect(html(book)).toContain('data-testid="wx-crown-series-equipment"');
  expect(html(book)).toContain('value="net_pressure" selected=""');
  expect(html(book,true)).toMatch(/disabled="" data-testid="wx-crown-series-training"/);
  expect(html(undefined)).not.toContain('data-testid="wx-crown-series-training"');
});

it('labels actual wins and losses for available Crown Quick opponents, not simulated Live tactics',()=>{
  const [first,second]=CROWN_SERIES_RIVALS;
  const base=createArchiveCareer(1000,'sport-stable');
  const state={...base,cleared:4,titles:4,wins:4,matchSeq:10,
    world:{...base.world!,rivals:{[first!]:{played:3,won:2}}}};
  const book=startCrownSeries(state,undefined,first!,5)!;
  const noop=()=>{};
  const html=(active:typeof book|undefined,ru=false)=>renderToStaticMarkup(<CrownClubSeries state={state} ru={ru}
    t={(en,translated)=>ru?translated:en} busy={false} controls={{book:active,start:noop,play:noop,cancel:noop}}/>);
  expect(html(undefined)).toContain('2 wins · 1 loss');
  expect(html(undefined)).not.toContain('wx-crown-series-start-record-1');
  expect(html(book)).toContain('2 wins · 1 loss');
  expect(html(book,true)).toContain('Побед: 2 · поражений: 1');
  expect(html(book)).toContain(`Play Quick set vs ${first!.replace('&','&amp;')}`);
  expect(html(book)).not.toContain('wx-crown-series-style');
  const leg=playCrownSeriesRound(state,book,5,first!,'balanced')!;
  expect(nextCrownSeriesPair(leg.book)).toBe(second);
});
