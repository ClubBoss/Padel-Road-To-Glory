import { renderToStaticMarkup } from 'react-dom/server';
import { expect,it } from 'vitest';
import { initializeFunctionalWorld } from '../v10d/career';
import { createArchiveCareer } from '../v10g/sportFirst';
import { matchIntent } from '../waveX2/waveX2Model';
import { PartnershipPursuit } from './PartnershipPursuitPanel';
import { startPartnershipPursuit } from './partnershipPursuit';

it('offers distinct ordinary goals and renders one real reconnection or completed receipt, never both', () => {
  const state = {...initializeFunctionalWorld(createArchiveCareer(1000, 'sport-stable')),cleared:2};
  const goal = startPartnershipPursuit(state,'career','partner_lucas');
  const controls = { namespace:'career', choose:()=>{}, stop:()=>{}, open:()=>{},
    intent:matchIntent(state,{kind:'ordinary',name:'Marcos & Elena'}) };
  const render = (snapshot:typeof state, chosen:typeof goal, ru = false) => renderToStaticMarkup(
    <PartnershipPursuit state={snapshot} controls={{...controls,goal:chosen}} t={(en,russian)=>ru ? russian : en}/>);
  expect(render(state,undefined)).toMatch(/Build with Mateo.*Win with Sofia.*Win with Lucas/);
  expect(render(state,goal)).toContain('Review Lucas Lind in Partners');
  expect(render({...state,trialPartner:'partner_lucas'},goal,true)).toContain('К подготовке: Marcos &amp; Elena');
  const earned = {...state,athlete:{...state.athlete,story:{...state.athlete.story,
    pairHistory:{partner_lucas:{played:2,wins:1,sessions:0}}}}};
  const markup = render(earned,goal);
  expect(markup).toContain('Goal reached: First recorded set won with Lucas Lind');
  expect(markup).not.toContain('wx-partnership-action');
  expect(render({...state,draft:{rivalName:'Marcos & Elena'} as NonNullable<typeof state.draft>},goal)).not.toContain('wx-partnership-action');
});
