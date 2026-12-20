import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import type { LiveMatchRecord } from '../liveSettlement/record';
import { createArchiveCareer } from '../v10g/sportFirst';
import { initializeFunctionalWorld, recordCareerWorld } from '../v10d/career';
import { incExtension } from '../incrementalV02/extension';
import { wrapCandidate } from '../liveSettlement/candidateSave';
import { crownRivalPreparation } from './crownRivalPreparation';
import { WorldBook } from './LivingWorld';

const rival='Mia & Leo';
const fresh=initializeFunctionalWorld(createArchiveCareer(1000,'sport-stable'));
const state={...fresh,matchSeq:1,wins:0,world:recordCareerWorld(fresh,rival,false,false)};
const record={slot:'1000:delta:1',matchId:'only-the-host-provides-the-committed-record',
  setup:{seq:1,seed:'1000:delta:1',frontierIndex:0,champion:false,rivalName:rival},
  outcome:{winner:'far',finalScore:{setsWonPlayer:0,setsWonOpponent:1,gamesPlayer:2,gamesOpponent:4}}} as unknown as LiveMatchRecord;
const onPreparePair=vi.fn();
const render=(patch:Partial<Parameters<typeof WorldBook>[0]> = {}) => renderToStaticMarkup(
  <WorldBook state={state} ru={false} t={en=>en} onPreparePair={onPreparePair} showSeason={false}
    latestCareerLiveRecord={record} {...patch}/>);

it('reports honest current totals and latest loss without overriding ordinary preparation',()=>{
  const markup=render();
  expect(markup).toContain('data-testid="lw-career-chronicle"');
  expect(markup).toContain('0 wins · 1 loss');
  expect(markup).toContain('2–4');
  expect(markup).not.toContain('data-testid="lw-chronicle-prepare"');
  expect(onPreparePair).not.toHaveBeenCalled();
});

it('never substitutes stale or cross-career history or offers a protected or busy return',()=>{
  expect(render({latestCareerLiveRecord:{...record,slot:'2000:delta:1'}})).not.toContain('data-testid="lw-chronicle-prepare"');
  expect(render({latestCareerLiveRecord:{...record,setup:{...record.setup,seq:2}}})).toContain('Latest set details not recorded.');
  expect(render({latestCareerLiveRecord:{...record,setup:{...record.setup,champion:true}}})).not.toContain('data-testid="lw-chronicle-prepare"');
  expect(render({state:{...state,draft:{} as never}})).not.toContain('data-testid="lw-chronicle-prepare"');
  expect(render({disabled:true})).not.toContain('data-testid="lw-chronicle-prepare"');
});


it('shows earned honors and honest imported history, using the existing validated post-Crown path',()=>{
  const start=incExtension('phase2-200',2).prepareInitial!(wrapCandidate(fresh)).delta;
  const crownRival='Santi & Clara';
  const initial={...start,matchSeq:12,wins:9,cleared:4,titles:4};
  const late={...initial,world:{...recordCareerWorld(initial,crownRival,false,false)!,importedSets:1}};
  const live={...record,slot:'1000:delta:12',setup:{...record.setup,rivalName:crownRival,frontierIndex:3,seq:12,seed:'1000:delta:12'}};
  const open=vi.fn();
  const controls={canPrepare:(name:string)=>Boolean(crownRivalPreparation(late,name,{plan:'balanced',sideEnabled:true})),open};
  const before=JSON.stringify(late);
  const html=render({state:late,latestCareerLiveRecord:live,postCrownRivalPreparation:controls});
  expect(html).toContain('9 wins · 3 losses');
  expect(html).toContain('individual results may be missing');
  expect(html).toContain('data-testid="lw-chronicle-honors"');
  expect(html).toContain('Prepare Live vs Santi &amp; Clara');
  expect(render({state:late,latestCareerLiveRecord:live,postCrownRivalPreparation:{...controls,canPrepare:()=>false}}))
    .not.toContain('data-testid="lw-chronicle-prepare"');
  expect(render({state:late,latestCareerLiveRecord:live})).not.toContain('data-testid="lw-chronicle-prepare"');
  expect(JSON.stringify(late)).toBe(before);
  expect(open).not.toHaveBeenCalled();
});
