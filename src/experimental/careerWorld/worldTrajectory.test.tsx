import { renderToStaticMarkup as markup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { freshArchive } from '../bplus/archive';
import { createDelta } from '../w19/deltaEngine';
import { CrownLead } from './CrownCard';
import { ListShelf } from './ListShelf';
import { crownCall } from './crown';
import { listDue, listOrder } from './ladder';
import { freshWorldBlock, type WorldBlock } from './model';
import type { NextMatch } from '../waveX2/waveX2Model';
import { worldMeeting } from './worldRivalReadout';

const state={...createDelta(1796800400000),cleared:4,matchSeq:25,rivalIdentityV1:1 as const,rivalIdentityEnrolledV1:1 as const};
const clubWin={first:[9,1,3,1],last:[9,1,3,1],best:[9,1,3,1],run:1,plans:{balanced:[1,0]}};
const world={...freshWorldBlock(state),seq:25,crown:{n:0,from:27,run:0,best:0,met:{}},rivals:{'Lara & Teo':clubWin}} as unknown as WorldBlock;
const call=crownCall(state,world)!;
const list=listDue(state,world)!;
const intent={champion:false,rivalName:list.pair.name,live:false,call:list.pair,list:list.no,postCrownOrdinaryLive:true} as const;
const html=(next:NextMatch|null)=>markup(<CrownLead call={call} world={world} state={state} actual={next} ground={undefined} list={list} />);

describe('Career World trajectory, controlled presentation fixtures',()=>{
  it('distinguishes the generated namesake and presents its actual world origin, profile and first challenge',()=>{
    expect(list.pair.id).toBe('n40');
    expect(html(intent)).toContain('Mexico City');
    expect(html(intent)).toContain('Power');
    expect(html(intent)).toContain('Municipal Club');
    expect(html(intent)).toContain('First meeting');
    const shelf=markup(<ListShelf state={state} world={world}/>);
    expect(shelf).toContain('Mexico City');
    expect(shelf).toContain('Power');
    expect(shelf).toContain('First win');
    expect(shelf).not.toContain('Won 3:1');
  });
  it('does not turn a legacy shared namesake record into new world history',()=>{
    const legacy={...state,rivalIdentityV1:undefined,rivalIdentityEnrolledV1:undefined};
    expect(worldMeeting(legacy,world,list.pair)).toBe('Shared earlier record');
    expect(worldMeeting(state,world,list.pair)).toBe('First meeting');
    expect(world.rivals['Lara & Teo']!.last).toEqual([9,1,3,1]);
  });
  it('never advertises the list opponent as the next set when the actual eligible selection is the Arena cup',()=>{
    const cup={champion:true,rivalName:'Helena & Marco',arenaEvent:'glass',live:false,lateLive:true} as const;
    const out=html(cup);
    expect(out).toContain('Glass Cup');
    expect(out).toContain('Helena &amp; Marco');
    expect(out).not.toContain('Lara &amp; Teo');
    expect(out).not.toContain('Next on list');
  });
  it('shows a real remaining plan as a mastery goal only after the first round',()=>{
    const all=Object.fromEntries(listOrder(String(state.athlete.createdAtMs)).map(p=>[p.name==='Lara & Teo'?'Lara & Teo#n40':p.name,{...clubWin}]));
    const second={...world,rivals:all} as unknown as WorldBlock;
    const shelf=markup(<ListShelf state={state} world={second}/>);
    expect(shelf).toContain('Round 2 of 3');
    expect(shelf).toContain('Win with Aggression or Defence');
  });
});

it('shows all three rounds and cumulative mastery, not just the current round count',()=>{
  const shelf=markup(<ListShelf state={state} world={world}/>);
  expect(shelf).toContain('data-testid="cw-list-rounds"');
  expect(shelf).toContain('Round 1:');
  expect(shelf).toContain('Round 2:');
  expect(shelf).toContain('Round 3:');
  expect(shelf).toContain('0/243');
});


it('keeps detailed game progress in the expanded whole list rather than crowding its entry',()=>{
  const shelf=markup(<ListShelf state={state} world={world}/>);
  const whole=shelf.indexOf('data-testid="cw-list-whole"'),detail=shelf.indexOf('data-testid="cw-list-taken"');
  expect(whole).toBeGreaterThan(0);
  expect(detail).toBeGreaterThan(whole);
  expect(shelf).toContain('A lost set counts too.');
});

it('offers exactly one direct preparation only for the authoritative v7 list intent',()=>{
  const v7={...state,archive:{...freshArchive('sport-stable'),rarityPoolV1:7 as const}};
  const go=()=>{};
  const before=JSON.stringify({v7,world});
  const show=(actual?:NextMatch, d= v7, onGo:typeof go|undefined=go)=>markup(<ListShelf state={d} world={world} listOffer={actual} onGo={onGo}/>);
  const ready=show(intent);
  expect(ready.match(/data-testid="cw-list-prepare"/g)).toHaveLength(1);
  expect(ready).toContain('Prepare set against Lara &amp; Teo');
  expect(show()).not.toContain('cw-list-prepare');
  expect(show({...intent,list:list.no+1})).not.toContain('cw-list-prepare');
  expect(show({...intent,call:{...list.pair,id:'n0'}})).not.toContain('cw-list-prepare');
  expect(show({...intent,rivalName:'Another pair'})).not.toContain('cw-list-prepare');
  expect(markup(<ListShelf state={v7} world={world} listOffer={intent}/>)).not.toContain('cw-list-prepare');
  expect(markup(<ListShelf state={state} world={world} listOffer={intent} onGo={go}/>)).not.toContain('cw-list-prepare');
  expect(JSON.stringify({v7,world})).toBe(before);
});
