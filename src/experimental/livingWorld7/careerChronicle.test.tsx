import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import type { LiveMatchRecord } from '../liveSettlement/record';
import { createArchiveCareer } from '../v10g/sportFirst';
import { initializeFunctionalWorld, recordCareerWorld } from '../v10d/career';
import { incExtension } from '../incrementalV02/extension';
import { wrapCandidate } from '../liveSettlement/candidateSave';
import { chronicleWinningRound } from './careerChronicle';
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

it('offers existing setup-linked development alongside the guarded rematch only for the recorded win',()=>{
  const start=incExtension('phase2-200',2).prepareInitial!(wrapCandidate(fresh)).delta;
  const crownRival='Santi & Clara';
  const initial={...start,matchSeq:12,wins:9,cleared:4,titles:4};
  const late={...initial,world:recordCareerWorld(initial,crownRival,false,true)};
  const live={...record,slot:'1000:delta:12',
    setup:{...record.setup,rivalName:crownRival,frontierIndex:3,seq:12,seed:'1000:delta:12',
      courtSideV1:'right' as const,styles:{near:'attacking' as const,far:'balanced' as const}},
    outcome:{...record.outcome,winner:'near' as const,finalScore:{...record.outcome.finalScore,gamesPlayer:4,gamesOpponent:2,setsWonPlayer:1,setsWonOpponent:0}}};
  const round={rival:crownRival,seq:12,matchId:live.matchId,side:'right' as const,plan:'net_pressure' as const,angle:0,rush:0} as const;
  const book={version:1 as const,career:'1000',startedAfter:10,rounds:[round]};
  expect(chronicleWinningRound(late,live,book)).toBe(round);
  expect(chronicleWinningRound(late,live,{...book,career:'different'})).toBeUndefined();
  expect(chronicleWinningRound(late,live,{...book,rounds:[{...round,matchId:'older'}]})).toBeUndefined();
  expect(chronicleWinningRound(late,live,{...book,rounds:[{...round,side:'left'}]})).toBeUndefined();
  expect(chronicleWinningRound(late,live,{...book,rounds:[{...round,plan:'balanced'}]})).toBeUndefined();
  const open=vi.fn();
  const controls={canPrepare:()=>true,open,development:{rival:crownRival,matchId:live.matchId,axis:'endurance' as const,open}};
  const html=render({state:late,latestCareerLiveRecord:live,postCrownRivalPreparation:controls});
  expect(html).toContain('data-testid="lw-chronicle-training" data-axis="endurance"');
  expect(html).toContain('Review endurance for this setup');
  expect(html).toContain('Prepare Live vs Santi &amp; Clara');
  expect(render({state:late,latestCareerLiveRecord:{...live,matchId:'another'},postCrownRivalPreparation:controls}))
    .not.toContain('lw-chronicle-training');
  expect(render({state:late,latestCareerLiveRecord:live,postCrownRivalPreparation:{...controls,canPrepare:()=>false}}))
    .not.toContain('lw-chronicle-training');
  expect(open).not.toHaveBeenCalled();
});

it('connects the recorded ordinary rival to its exact Live score and the existing lawful preparation',()=>{
  const open=render({initialProfile:rival});
  expect(open).toContain('data-testid="lw-chronicle-rival"');
  expect(open).toContain('aria-label="Open pair profile: Mia &amp; Leo"');
  expect(open).toMatch(/data-testid="lw-profile-last"[^>]*><dt>Last set<\/dt><dd[^>]*>Lost 2–4</);
  expect(open).toContain('data-testid="lw-prepare-pair"');
  expect(open).not.toContain('data-testid="lw-chronicle-prepare"');
  expect(render({initialProfile:'Nora & Sam'})).not.toContain('data-testid="lw-profile-last"');
  const busy=render({initialProfile:rival,state:{...state,draft:{} as never}});
  expect(busy).toContain('data-testid="lw-profile-last"');
  expect(busy).not.toContain('data-testid="lw-prepare-pair"');
});

it('does not connect another career, a protected result, or an unrecorded head-to-head',()=>{
  for(const props of [
    {latestCareerLiveRecord:{...record,slot:'2000:delta:1'}},
    {latestCareerLiveRecord:{...record,setup:{...record.setup,champion:true}}},
    {state:{...state,world:{...state.world!,rivals:{}}}},
  ]){
    const html=render({initialProfile:rival,...props});
    expect(html).not.toContain('data-testid="lw-chronicle-rival"');
    expect(html).not.toContain('data-testid="lw-profile-last"');
  }
});

it('turns only earned titles into precise club links without inventing an older clinching score',()=>{
  const titled={...state,cleared:1,titles:1};
  const html=render({state:titled,initialProfile:'Inez & Dani'});
  expect(html).toContain('data-testid="lw-chronicle-title-0"');
  expect(html).not.toContain('data-testid="lw-chronicle-title-1"');
  expect(html).toContain('aria-label="Review title at Municipal Club"');
  expect(html).toContain('data-testid="lw-title-memory-0"');
  expect(html).toContain('Clinching score not recorded here.');
  expect(html.split('data-testid="lw-title-memory-0"')[1]?.split('</p>')[0]).not.toContain('2–4');
  expect(html).toContain('data-testid="lw-chronicle-rival"');
  expect(html).not.toContain('data-testid="lw-prepare-pair"');
});
