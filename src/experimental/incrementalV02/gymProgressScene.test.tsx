import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { localCareerUrl } from '../../../scripts/local-career-profile.mjs';
import { createArchiveCareer } from '../v10g/sportFirst';
import { enableExpandedLedgerOnFreshDelta } from './ledgerMigration';
import { act, freshInc, INC_VERSION_V2, configOf, trackLevel, trackYield } from './state';
import { homeEffort } from '../v10c/development';
import { trainingBonus } from './economy';
import { IncHomePanel } from './IncHomePanel';
import type { ComponentProps } from 'react';
import type { IncSave } from './extension';

it('projects the actual saved five stations and a completed purchase; inspect controls never create a new purchase',()=>{
  const delta=enableExpandedLedgerOnFreshDelta(createArchiveCareer(1000,'sport-stable'));
  const inc=freshInc(delta,'phase2-200',undefined,INC_VERSION_V2);
  const bought=act({delta,inc},{op:'buy',track:'power',count:1},INC_VERSION_V2)!;
  expect(bought.delta.athlete.axes).toEqual(delta.athlete.axes);
  expect(trackLevel(bought.inc,'power')).toBe(2);
  const actualBefore=homeEffort(delta,'power')+trainingBonus(homeEffort(delta,'power'),trackYield(inc,'power'));
  const actualAfter=homeEffort(bought.delta,'power')+trainingBonus(homeEffort(bought.delta,'power'),trackYield(bought.inc,'power'));
  expect(configOf(bought.inc)).toEqual(configOf(inc));
  const render=(state=bought.delta,extension=bought.inc,ru=false)=>{
    const dispatch=vi.fn();
    const props:ComponentProps<typeof IncHomePanel>={prop:{inc:extension,cashCents:state.athlete.economy.cashCents,act:dispatch},
      state,ru,t:(en,russian)=>ru?russian:en,disabled:false,clubhouse:true};
    const html=renderToStaticMarkup(<IncHomePanel {...props}/>);
    expect(dispatch).not.toHaveBeenCalled();
    return html;
  };
  expect(render()).not.toContain('inc2-gym-scene');
  vi.stubGlobal('window',{location:localCareerUrl({profile:'full',unifiedAlpha:true})});
  try {
    const html=render();
    expect(html.match(/data-testid="inc2-gym-station-/g)).toHaveLength(5);
    expect(html).toMatch(/inc2-gym-station-power" data-full="false" data-level="2"/);
    expect(html).toContain('data-gym-activity="buy"');
    expect(html).toContain('Inspect upgraded station');
    expect(html).toMatch(new RegExp(`<b>${actualBefore} <svg[^>]*[\\s\\S]*?</svg> ${actualAfter} effort</b>`));
    expect(html.match(/data-testid="inc2-buy-power"/g)).toHaveLength(1);
    expect(render(bought.delta,{...bought.inc,last:null})).not.toContain('inc2-gym-purchase-benefit');
    const capped={...bought.delta,athlete:{...bought.delta.athlete,axes:{...bought.delta.athlete.axes,power:30}}};
    expect(render(capped)).not.toContain('inc2-gym-purchase-benefit');
    expect(render(bought.delta,bought.inc,true)).toContain('Последнее улучшение');
  } finally {vi.unstubAllGlobals();}
});

it('recognizes a genuinely completed and reloaded funded drill without granting more effort',async()=>{
  const { advanceCandidate }=await import('../liveSettlement/candidateCareer');
  const { decodeCandidate,encodeCandidate,wrapCandidate }=await import('../liveSettlement/candidateSave');
  const { startHomeProgram }=await import('../v10c/development');
  const { PHASE2_V2 }=await import('./economy');
  const { afterAdvance,incProgression,reconcile }=await import('./state');
  const time=1_800_000_000_000;
  const fresh=reconcile(wrapCandidate(enableExpandedLedgerOnFreshDelta(createArchiveCareer(time,'sport-stable'))) as IncSave,'phase2-200',INC_VERSION_V2);
  const bought=act(fresh,{op:'buy',track:'agility',count:1},INC_VERSION_V2)!;
  const started={...bought,delta:startHomeProgram(bought.delta,'agility')};
  const done=advanceCandidate(started,time+60_000,incProgression(PHASE2_V2,started.inc)) as IncSave;
  const settled=reconcile(afterAdvance(started,done),'phase2-200',INC_VERSION_V2);
  expect(settled.inc!.last).toEqual({kind:'drill',track:'agility',base:12,bonus:1});
  const restored=decodeCandidate(encodeCandidate(settled)) as typeof settled;
  const before=encodeCandidate(restored);
  vi.stubGlobal('window',{location:localCareerUrl({profile:'full',unifiedAlpha:true})});
  try {
    const dispatch=vi.fn();
    const html=renderToStaticMarkup(<IncHomePanel prop={{inc:restored.inc!,cashCents:restored.delta.athlete.economy.cashCents,act:dispatch}}
      state={restored.delta} ru={false} t={en=>en} disabled={false} clubhouse/>);
    expect(html).toContain('data-gym-activity="drill"');
    expect(html).toContain('+13 effort');
    expect(html).toContain('Last completed gym activity');
    expect(encodeCandidate(restored)).toEqual(before);
    expect(dispatch).not.toHaveBeenCalled();
  } finally {vi.unstubAllGlobals();}
});
