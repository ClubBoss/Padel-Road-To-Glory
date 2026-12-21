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

it('lets a completed Quick loss open the same lawful pair in Live, without restarting its series',()=>{
  const base=createArchiveCareer(1000,'sport-stable');
  const [first,second]=CROWN_SERIES_RIVALS;
  const state={...base,cleared:4,titles:4,matchSeq:12,
    world:{...base.world!,rivals:{[first!]:{played:1,won:0},[second!]:{played:1,won:0}}},last:null};
  // An older signed series no longer owns the current receipt. Use the normal decoder's
  // stored history branch, not an artificial new sporting settlement.
  const advanced={...state,matchSeq:13};
  const book={version:1 as const,career:state.athlete.createdAtMs,latest:{id:5,startSeq:10,first:first!,rounds:[
    {rival:first!,seq:11,gamesFor:0,gamesAgainst:4,won:false},
    {rival:second!,seq:12,gamesFor:1,gamesAgainst:4,won:false},
  ]}};
  const noop=()=>{};
  const html=(opts:Partial<Parameters<typeof CrownClubSeries>[0]>={},controls:Partial<Parameters<typeof CrownClubSeries>[0]['controls']>={})=>
    renderToStaticMarkup(<CrownClubSeries state={advanced} ru={false} t={(en)=>en} busy={false}
      controls={{book,start:noop,cancel:noop,play:noop,...controls}}
      terminalLive={{canPrepare:()=>true,open:noop}} {...opts}/>);
  expect(html().match(/data-testid="wx-crown-series-live-rematch"/g)).toHaveLength(2);
  const onlySecond=html({terminalLive:{canPrepare:rival=>rival===second,open:noop}});
  expect(onlySecond.match(/data-testid="wx-crown-series-live-rematch"/g)).toHaveLength(1);
  expect(onlySecond).toContain(`data-rival="${second!.replace('&','&amp;')}"`);
  const settledWin={ ...book,latest:{...book.latest,rounds:[
    {...book.latest.rounds[0]!,won:true,gamesFor:4,gamesAgainst:0},book.latest.rounds[1]!,
  ]}};
  expect(html({state:{...advanced,world:{...advanced.world!,rivals:{
    ...advanced.world!.rivals,[first!]:{played:1,won:1},
  }}}},{book:settledWin}).match(/data-testid="wx-crown-series-live-rematch"/g)).toHaveLength(1);
  for (const denied of [html({busy:true}),html({terminalLive:undefined}),html({state}),
    html({}, {book:{...book,career:9999}}),
    html({}, {book:{...book,active:{id:6,startSeq:13,first:second!,rounds:[]}}})])
    expect(denied).not.toContain('wx-crown-series-live-rematch');
});
