import { expect, it, vi } from 'vitest';
import { Children, isValidElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CrownMasteryCard } from '../livingWorld7/CrownMasteryCard';
import type { CrownMastery } from '../livingWorld7/crownMastery';
import { d23RivalPolicyForOrdinaryLive } from '../livePractice/d23RivalAdapter';
import { rivalOpeningComparison, rivalPolicyRallyRead } from './matchupRead';

const en = (text: string) => text;
const ru = (_text: string, translation: string) => translation;
const policy = (frontierIndex: number, rivalName: string) =>
  d23RivalPolicyForOrdinaryLive({frontierIndex, rivalName, champion:false}, true);
const bruno = policy(3,'Bruno & Alba');
const santi = policy(3,'Santi & Clara');
const nora = policy(0,'Nora & Sam');

it('finds a usable alternate opening and rally observation for three actual ordinary policies',()=>{
  expect(rivalOpeningComparison('patient_defense',bruno,en)).toMatchObject({
    plan:'net_pressure', cue:expect.stringContaining('front-corner volleys'),
  });
  expect(rivalOpeningComparison('net_pressure',santi,en)).toMatchObject({
    plan:'patient_defense', cue:expect.stringContaining('placement duels'),
  });
  expect(rivalOpeningComparison('patient_defense',nora,ru)).toMatchObject({
    plan:'net_pressure', cue:expect.stringContaining('первой свечой'),
  });
  expect(rivalPolicyRallyRead('net_pressure',bruno,en)).toBe(
    rivalPolicyRallyRead('net_pressure',policy(1,'Lina & Hugo'),en),
  );
});

it('never suggests the current opening, the other already-counted plan, or an unverified tactical cue',()=>{
  expect(rivalOpeningComparison('net_pressure',santi,en,'patient_defense')).toMatchObject({plan:'balanced'});
  expect(rivalOpeningComparison('net_pressure',{version:2,far:bruno?.far},en)).toBeUndefined();
  expect(rivalOpeningComparison('net_pressure',policy(0,'Mia & Leo'),en)).toBeUndefined();
  expect(rivalOpeningComparison('net_pressure',policy(3,'Helena & Marco'),en)).toBeUndefined();
  expect(rivalOpeningComparison('net_pressure',undefined,en)).toBeUndefined();
});

it('renders a prepared alternative beside a preserved earned opening, only with authoritative policy and availability',()=>{
  const book:CrownMastery={ version:1,career:'1',startedAfter:11,rounds:[
    { rival:'Bruno & Alba',matchId:'00000000000001',seq:12,plan:'patient_defense',side:'right',angle:0,rush:2 },
  ] };
  const render = (available:boolean, withPolicy:boolean) => renderToStaticMarkup(<CrownMasteryCard book={book}
    available={available} ru={false} t={en} start={()=>undefined} prepare={()=>undefined}
    rivalPolicy={withPolicy ? name=>policy(3,name) : undefined}/>);
  const view=render(true,true);
  expect(view).toContain('Recall plan and side');
  expect(view).toContain('data-testid="crown-mastery-compare-opening" data-rival="Bruno &amp; Alba" data-plan="net_pressure"');
  expect(view).toContain('data-testid="crown-mastery-compare-opening" data-rival="Santi &amp; Clara" data-plan="balanced"');
  expect(render(false,true)).not.toContain('crown-mastery-compare-opening');
  expect(render(true,false)).not.toContain('crown-mastery-compare-opening');
});

it('routes an explicit compare to the existing preparation callback without erasing registered recall',()=>{
  const prepare=vi.fn();
  const book:CrownMastery={version:1,career:'1',startedAfter:11,rounds:[
    {rival:'Bruno & Alba',matchId:'00000000000001',seq:12,plan:'patient_defense',side:'right',angle:0,rush:2},
  ]};
  type ButtonProps = {children?:ReactNode; 'data-testid'?:string; 'data-rival'?:string; onClick?:(event:{detail:number})=>void};
  const view=CrownMasteryCard({book,available:true,ru:true,t:ru,prepare,start:vi.fn(),rivalPolicy: name=>policy(3,name)});
  const controls:ButtonProps[]=[];
  function findButtons(nodes:ReactNode) {
    Children.forEach(nodes,node=>{
      if (!isValidElement<ButtonProps>(node)) return;
      if (node.type==='button') controls.push(node.props);
      findButtons(node.props.children);
    });
  }
  findButtons(view);
  const control=(id:string)=>controls.find(props=>props['data-testid']===id && props['data-rival']==='Bruno & Alba');
  expect(prepare).not.toHaveBeenCalled();
  control('crown-mastery-compare-opening')?.onClick?.({detail:1});
  control('crown-mastery-prepare')?.onClick?.({detail:0});
  expect(prepare.mock.calls).toEqual([
    ['Bruno & Alba','net_pressure','right',false],
    ['Bruno & Alba','patient_defense','right',true],
  ]);
  expect(book.rounds[0]?.plan).toBe('patient_defense');
});
