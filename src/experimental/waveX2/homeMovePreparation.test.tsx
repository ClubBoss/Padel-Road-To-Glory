import { Children, isValidElement, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { creditCash } from '../../core/economy/ledger';
import { freshRpg } from '../../lib/legacies/progression';
import { TRACKS } from '../incrementalV02/economy';
import { IncHomePanelContent } from '../incrementalV02/IncHomePanel';
import { enableExpandedLedgerOnFreshDelta } from '../incrementalV02/ledgerMigration';
import { act, INC_VERSION_V2, moveQuote, reconcile, trackYield } from '../incrementalV02/state';
import type { IncSave } from '../incrementalV02/extension';
import { wrapCandidate } from '../liveSettlement/candidateSave';
import { createArchiveCareer } from '../v10g/sportFirst';
import { deltaFrontier } from '../w19/deltaEngine';
import { homeMoveTarget, homeMoveOutcome } from './homeMovePreparation';
import { preparationChoice } from './rematchPreparation';
import { matchIntent } from './waveX2Model';

// Synthetic, ledger-valid Move fixture, not earned progression or a browser save.
function moveReady() {
  const delta = enableExpandedLedgerOnFreshDelta(createArchiveCareer(1_800_000_000_000, 'sport-stable'));
  const grant = creditCash(delta.athlete.economy, 1_000_000, 'delta:1:move-fixture');
  const funded = { ...delta, txSeq: 1, athlete: { ...delta.athlete, economy: grant.ledger } };
  let save: IncSave = reconcile({ ...wrapCandidate(funded), rpg: freshRpg() }, 'phase2-200', INC_VERSION_V2);
  for (const track of TRACKS) {
    const next = act(save, { op: 'buy', track, count: 'max' }, INC_VERSION_V2);
    if (!next) throw Error('The synthetic setup must legally reach the tier cap.');
    save = next;
  }
  const rival = deltaFrontier(save.delta).ordinaryRivals[1]!.name;
  const selected = matchIntent(save.delta, { kind: 'ordinary', name: rival });
  const target = homeMoveTarget(save.delta, selected, true, 'patient_defense', 'left')!;
  const price = moveQuote(save.inc!)!;
  return { save, rival, selected, target, price };
}

describe('same ordinary preparation after optional Home Move or Hold', () => {
  it('reuses the exact selected rival, tactic and side before and after an authoritative Move', () => {
    const { save, selected, rival, target, price } = moveReady();
    expect(matchIntent(save.delta)?.rivalName).not.toBe(rival);
    expect(homeMoveOutcome(save.inc!, target)).toBe('hold');
    expect(preparationChoice(save.delta, target, true)).toEqual({ kind: 'ordinary', name: rival });
    expect(homeMoveTarget(save.delta, selected, false, 'patient_defense', 'left')).toBeUndefined();
    const walletBefore = save.delta.athlete.economy.cashCents;
    const yieldsBefore = TRACKS.map(track => trackYield(save.inc!, track));
    const moved = act(save, { op: 'move' }, INC_VERSION_V2)!;
    const sameTarget = homeMoveTarget(moved.delta, selected, true, 'patient_defense', 'left')!;
    const request = { target, nextTier: save.inc!.tier + 1, price };
    expect(moved.delta.athlete.economy.cashCents).toBe(walletBefore - price);
    expect(TRACKS.map(track => trackYield(moved.inc!, track))).toEqual(yieldsBefore);
    expect(moved.delta.matchSeq).toBe(save.delta.matchSeq);
    expect(moved.delta.draft).toBeFalsy();
    expect(homeMoveOutcome(moved.inc!, sameTarget, request)).toBe('moved');
    expect(preparationChoice(moved.delta, sameTarget, true)).toEqual({ kind: 'ordinary', name: rival });
    expect(sameTarget).toMatchObject({ rival, plan: 'patient_defense', side: 'left' });
  });

  it('does not claim a move on a stale, rejected, changed or untracked request', () => {
    const { save, selected, target, price } = moveReady();
    const moved = act(save, { op: 'move' }, INC_VERSION_V2)!;
    const request = { target, nextTier: save.inc!.tier + 1, price };
    expect(homeMoveOutcome(save.inc!, target, request)).toBe('hold');
    expect(homeMoveOutcome(moved.inc!, target)).toBeUndefined();
    expect(homeMoveOutcome(moved.inc!, undefined, request)).toBeUndefined();
    expect(homeMoveOutcome(moved.inc!, { ...target, seq: target.seq + 1 }, request)).toBeUndefined();
    expect(homeMoveOutcome(moved.inc!, { ...target, plan: 'balanced' }, request)).toBeUndefined();
    expect(homeMoveOutcome(moved.inc!, { ...target, side: 'right' }, request)).toBeUndefined();
    expect(homeMoveOutcome(moved.inc!, target, { ...request, price: price + 1 })).toBeUndefined();
    expect(homeMoveTarget(save.delta, selected && { ...selected, live: false }, true, 'patient_defense', 'left')).toBeUndefined();
    expect(homeMoveTarget(save.delta, selected && { ...selected, champion: true }, true, 'patient_defense', 'left')).toBeUndefined();
  });
});

function clickControl(node: ReactNode, id: string): ((event: { detail: number }) => void) | undefined {
  for (const child of Children.toArray(node)) {
    if (isValidElement<{ children?: ReactNode; onClick?: (event: { detail: number }) => void; 'data-testid'?: string }>(child)) {
      if (child.props['data-testid'] === id) return child.props.onClick;
      const nested = clickControl(child.props.children, id);
      if (nested) return nested;
    }
  }
}

it('routes Hold and confirmed Move through the setup-only action, not an investment write', () => {
  const { save, rival } = moveReady();
  const moved = act(save, { op: 'move' }, INC_VERSION_V2)!;
  const open = vi.fn();
  const relocate = vi.fn();
  const actProp = vi.fn();
  const render = (phase: 'hold' | 'moved', disabled = false, clubhouse = true) => {
    const current = phase === 'moved' ? moved : save;
    return IncHomePanelContent({
      clubhouse, state: current.delta, disabled, t: en => en, ru: false,
      prop: { inc: current.inc!, cashCents: current.delta.athlete.economy.cashCents, act: actProp },
      movePreparation: { rival, phase, open, relocate },
    });
  };
  clickControl(render('hold'), 'inc2-move-preparation')?.({ detail: 0 });
  expect(open).toHaveBeenCalledExactlyOnceWith(true);
  expect(relocate).not.toHaveBeenCalled();
  expect(actProp).not.toHaveBeenCalled();
  clickControl(render('hold'), 'inc2-move')?.({ detail: 1 });
  expect(relocate).toHaveBeenCalledOnce();
  expect(actProp).not.toHaveBeenCalled();
  clickControl(render('moved'), 'inc2-move-preparation')?.({ detail: 1 });
  expect(open).toHaveBeenNthCalledWith(2, false);
  expect(clickControl(render('hold', true), 'inc2-move-preparation')).toBeUndefined();
  expect(clickControl(render('hold', false, false), 'inc2-move-preparation')).toBeUndefined();
});
