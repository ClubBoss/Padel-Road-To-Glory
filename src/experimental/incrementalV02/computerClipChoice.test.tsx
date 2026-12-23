import { CollectionMasteryProvider, type CollectionMasteryView } from '../collectionMastery/context';
import { expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { wrapCandidate } from '../liveSettlement/candidateSave';
import { createArchiveCareer } from '../v10g/sportFirst';
import { startHomeProgram } from '../v10c/development';
import type { IncSave } from './extension';
import { IncHomePanel } from './IncHomePanel';
import { enableExpandedLedgerOnFreshDelta } from './ledgerMigration';
import { act, INC_VERSION_V2, reconcile } from './state';

const T0 = 1_800_000_000_000;
const open = () => reconcile(
  wrapCandidate(enableExpandedLedgerOnFreshDelta(createArchiveCareer(T0, 'sport-stable'))) as IncSave,
  'phase2-200', INC_VERSION_V2,
);
const afterSport = () => {
  const h = open();
  return { ...h, delta: { ...h.delta, matchSeq: 1 } };
};

function panel(host: IncSave, extra: Partial<Parameters<typeof IncHomePanel>[0]> = {}, variant?: 1 | 2) {
  const perform = vi.fn();
  const value: CollectionMasteryView | undefined = variant ? {variant,record:{cups:{open:0,regional:0,national:0,world:0},finals:0,played:0}} : undefined;
  const html = renderToStaticMarkup(<CollectionMasteryProvider value={value}><IncHomePanel prop={{ inc:host.inc!, cashCents:host.delta.athlete.economy.cashCents,act:perform }}
    state={host.delta} clubhouse lifestyleB ru={false} disabled={false} t={(en,ru)=>extra.ru?ru:en} {...extra} /></CollectionMasteryProvider>);
  expect(perform).not.toHaveBeenCalled();
  return html;
}
const decision = 'data-testid="inc2-computer-clip-choice"';
const occurrences = (html: string, key: string) => html.split(`data-testid="${key}"`).length - 1;

it('brings the executable keep-cash clip and the strictly better one-level Computer option together without duplicating either action', () => {
  const html=panel(afterSport());
  expect(html).toContain(decision);
  const choice = html.split(decision)[1].split('</section>')[0];
  expect(choice).toContain('Record · 60s · +20 fans');
  expect(choice).toContain('Keep $185');
  expect(choice).toContain('Buy Computer Lv 2 · $20');
  expect(choice).toContain('+21 fans per clip · $165 left');
  expect(occurrences(html,'inc2-clip')).toBe(1);
  expect(occurrences(html,'inc2-buy-computer')).toBe(1);
  expect(occurrences(html,'inc2-max-computer')).toBe(1);
  expect(panel(afterSport(),{ru:true})).toContain('Останется $185');
});

it('surfaces the actual post-buy action without starting recording, and leaves the clip cancellable under the old rule', () => {
  const host=afterSport();
  const invested=act(host,{op:'buy',track:'computer',count:1},INC_VERSION_V2)!;
  expect(invested.inc!.content).toBeNull();
  expect(invested.delta.athlete.economy.cashCents).toBe(16500);
  const html=panel(invested);
  expect(html).toContain(decision);
  expect(html.split(decision)[1]).toContain('Record with upgraded Computer · 60s · +21 fans');
  expect(occurrences(html,'inc2-clip')).toBe(1);
  const running=act(invested,{op:'content'},INC_VERSION_V2)!;
  expect(running.delta.athlete.economy.cashCents).toBe(16500);
  expect(running.inc!.fans).toBe(invested.inc!.fans);
  const active=panel(running);
  expect(active).not.toContain(decision);
  expect(occurrences(active,'inc2-clip-cancel')).toBe(1);
});

it('retains ordinary actions outside opt-in and while blocked, with no special opportunity before a sporting action', () => {
  const h=afterSport();
  const outputs=[
    panel(h,{lifestyleB:false}), panel(h,{clubhouse:false}), panel(h,{disabled:true}), panel(h,{earthActive:true}),
    panel(open()),panel({...h,delta:startHomeProgram(h.delta,'agility')}),
  ];
  for (const html of outputs) {
    expect(html).not.toContain(decision);
    expect(occurrences(html,'inc2-clip')).toBe(1);
  }
});

it('puts optional club figures and unpurchased computer comparison after trainer and move controls in B only', () => {
  const host=afterSport(), html=panel(host,{},2);
  const trainer=html.indexOf('data-testid="clubhouse-home-upgrades"');
  const move=html.indexOf('data-testid="inc2-move-row"');
  for (const id of ['inc2-optional-computer','inc2-reputation-disclosure']) {
    const index=html.indexOf(`data-testid="${id}"`);
    expect(index).toBeGreaterThan(trainer);
    expect(index).toBeGreaterThan(move);
  }
  expect(html).toContain('Record · 60s · +20 fans');
  expect(html).toContain('Buy Computer Lv 2 · $20');
  expect(occurrences(html,'inc2-buy-computer')).toBe(1);
  expect(occurrences(html,'inc2-clip')).toBe(1);
  expect(panel(host,{},1)).toBe(panel(host));
  expect(panel(host,{ru:true},2)).toContain('Репутация клуба');
});

it('does not fold the fresh purchase payoff or running clip cancel in B', () => {
  const invested=act(afterSport(),{op:'buy',track:'computer',count:1},INC_VERSION_V2)!;
  const html=panel(invested,{},2);
  expect(html).not.toContain('inc2-optional-computer');
  expect(html).toContain('Record with upgraded Computer · 60s · +21 fans');
  const running=act(invested,{op:'content'},INC_VERSION_V2)!;
  expect(panel(running,{},2)).toContain('inc2-clip-cancel');
  expect(panel(afterSport(),{disabled:true},2)).not.toContain('inc2-optional-computer');
});
