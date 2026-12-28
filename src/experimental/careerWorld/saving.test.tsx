import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SavingChip, savingBar, savingWord, shortMoney, type Saving } from './saving';

const saving = (x: Partial<Saving> = {}): Saving => ({ kind: 'home', name: 'Shared Flat', left: 60_000, full: 100_000, short: 45_000, gain: 20_000, cash: 10_000, bank: 5_000, ...x });
describe('What the career saves for', () => {
  it('shows the paid part and what one more full bank adds, never more than the whole', () => {
    expect(savingBar(saving())).toEqual({ have: .55, soon: expect.closeTo(.2) });
    expect(savingBar(saving({ gain: 900_000 }))).toEqual({ have: .55, soon: expect.closeTo(.45) });
    expect(savingBar(saving({ short: 100 })).have).toBe(.98);
    expect(savingBar(saving({ short: 0 }))).toEqual({ have: 1, soon: 0 });
  });
  it('asks for the step that is really next', () => {
    expect(savingWord(saving())).toBe('$450 to go');
    expect(savingWord(saving({ short: 0, cash: 50_000, bank: 10_000 }))).toBe('Collect!');
    expect(savingWord(saving({ short: 0, cash: 60_000 }))).toBe('Move in!');
    expect(savingWord(saving({ short: 0, cash: 60_000, gymLeft: true }))).toBe('Fund gym');
    expect(savingWord(saving({ short: 0, cash: 50_000, bank: 10_000, gymLeft: true }))).toBe('Collect!');
    expect(savingWord(saving({ short: 0, cash: 60_000, kind: 'project' }))).toBe('Ready!');
  });
  it('rounds the missing money up', () => {
    expect([1, 99_901, 999_900, 1_000_001, 8_695_900].map(shortMoney)).toEqual(['$1', '$1,000', '$9,999', '$11k', '$87k']);
  });
  it('says all of it to a screen reader', () => {
    expect(renderToStaticMarkup(<SavingChip saving={saving()} onOpen={() => {}} />)).toContain('aria-label="Saving for Shared Flat, 55%. $450 to go"');
  });
});
