import { existsSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { ArchiveCase } from '../bplus/archive';
import type { DeltaState } from '../w19/deltaEngine';
import { createArchiveCareer } from '../v10g/sportFirst';
import { CaseHero, CaseOpening, CaseRow, CaseSaved, caseRevealPages } from './CaseOpening';
import { openCase, readNote, sealedIn, veiled } from './sealedCases';

const shirt = '1:jersey:common' as const, shoes = '1:shoes:rare' as const;
const won = (id: string, duplicate = false) => ({ kind: 'earned', milestone: 'milestone:first-win', seq: 1, tier: 1, draws: [{ id, duplicate }], ppHalf: 14, cashCents: 25 }) as unknown as ArchiveCase;
const career = (cases: ArchiveCase[], owned: string[], equipped = {}) => ({ archive: { cases, owned, equipped } }) as unknown as DeltaState;

describe('a won case stays closed until it is opened', () => {
  it('counts what an older career already has as opened, and every later case as closed', () => {
    const old = readNote(null, 'a', 2), cases = [won(shirt), won(shirt), won(shoes)];
    expect(sealedIn(cases.slice(0, 2), old)).toEqual([]);
    expect(sealedIn(cases, old)).toEqual([cases[2]]);
    expect(sealedIn(cases, openCase(old, 2))).toEqual([]);
  });
  it('survives a reload, and starts anew for another career, a shorter save or a broken note', () => {
    const raw = JSON.stringify(openCase(readNote(null, 'a', 0), 1));
    expect(readNote(raw, 'a', 3)).toEqual({ id: 'a', from: 0, opened: [1] });
    expect(readNote(raw, 'b', 3).from).toBe(3);
    expect(readNote(JSON.stringify({ id: 'a', from: 9, opened: [] }), 'a', 3).from).toBe(3);
    expect(readNote('{', 'a', 3).from).toBe(3);
  });
  it('keeps an earned backlog in order, ignoring purchases and preserving unopened entries when another is revealed', () => {
    const first = won(shirt), second = won(shoes), third = won(shirt, true);
    const bought = { ...won(shoes), kind: 'sport' } as unknown as ArchiveCase;
    const cases = [first, bought, second, third], note = readNote(null, 'a', 0);
    expect(sealedIn(cases, note)).toEqual([first, second, third]);
    expect(sealedIn(cases, openCase(note, 0))).toEqual([second, third]);
    expect(sealedIn(cases, readNote(JSON.stringify(openCase(openCase(note, 0), 3)), 'a', cases.length))).toEqual([second]);
  });
  it('never counts a bought case as closed', () => expect(sealedIn([{ ...won(shirt), kind: 'sport' } as unknown as ArchiveCase], readNote(null, 'a', 0))).toEqual([]));
  it('keeps a new item out of the wardrobe that is shown, but not one that is worn or was met before', () => {
    const box = won(shirt), state = career([box], [shirt, shoes]);
    expect(veiled(state, [box]).archive!.owned).toEqual([shoes]);
    expect(veiled(state, [])).toBe(state); expect(state.archive!.owned).toEqual([shirt, shoes]);
    expect(veiled(career([box], [shirt], { jersey: shirt }), [box]).archive!.owned).toEqual([shirt]);
    expect(veiled(career([box, won(shirt, true)], [shirt]), [box]).archive!.owned).toEqual([shirt]);
  });
  it('does not say what is inside before the opening', () => {
    expect(renderToStaticMarkup(<CaseRow count={2} onOpen={() => {}} />)).toMatch(/2 are waiting.*2 cases/);
    expect(renderToStaticMarkup(<CaseRow count={1} onOpen={() => {}} />)).not.toMatch(/Jersey|Common/);
  });
  it('shows the plain case until it opens, whatever is inside', () => {
    expect(renderToStaticMarkup(<CaseHero onOpen={() => {}} />).match(/cases\/\w+-\w+/g)!.filter(name => !name.startsWith('cases/common'))).toEqual([]);
    const html = renderToStaticMarkup(<CaseOpening receipt={won(shoes)} state={career([won(shoes)], [shoes])} onWear={() => {}} onClose={() => {}} />);
    const shown = html.match(/<img[^>]*data-shown[^>]*>/g)!;
    expect(shown).toHaveLength(1); expect(shown[0]).toContain('cases/rare-open');
    for (const rank of ['common', 'rare', 'epic', 'legendary']) for (const lid of ['closed', 'ajar', 'open']) expect(existsSync(`public/assets/career-art/cases/${rank}-${lid}.webp`)).toBe(true);
  });
  it('orders the reveal from each item to guaranteed cash and optional PP, then the complete receipt', () => {
    const box = won(shirt);
    expect(caseRevealPages({ ...box, draws: [...box.draws, { id: shoes, duplicate: false }]})).toEqual([{ kind: 'item', index: 0 }, { kind: 'item', index: 1 }, { kind: 'cash' }, { kind: 'pp' }, { kind: 'summary' }]);
    expect(caseRevealPages({ ...box, ppHalf: 0 })).toEqual([{ kind: 'item', index: 0 }, { kind: 'cash' }, { kind: 'summary' }]);
    expect(caseRevealPages({ ...box, ppHalf: 0, cashCents: 0 })).toEqual([{ kind: 'item', index: 0 }, { kind: 'summary' }]);
  });
  it('banks routine earned cases without exposing the contents or asking the player to open', () => {
    const html = renderToStaticMarkup(<CaseSaved count={3} />);
    expect(html).toContain('3 waiting at Home'); expect(html).not.toContain('button');
    expect(html).not.toContain('data-testid="cw-case-open"');
    const stock = renderToStaticMarkup(<CaseRow count={3} onOpen={() => {}} />);
    expect(stock).toContain('3 cases'); expect(stock).toContain('Earned');
  });
  it('reveals an exact historical Merge step, even when more copies arrived later', () => {
    const mastery = (duplicate: boolean, model = '1:racket:epic:drive') => ({ ...won(model, duplicate), masteryChest: { version: 1, bonusPpHalf: 0, pricePpHalf: 0 } as const });
    const first = mastery(false), promoted = mastery(true), other = mastery(true, '1:racket:epic:precision'), second = mastery(true);
    const boxes = [first, promoted, other, second, mastery(true)];
    const state = career(boxes, ['1:racket:epic:drive', '1:racket:epic:precision']);
    state.archive!.equipmentMastery = 1;
    const render = (receipt: ArchiveCase) => renderToStaticMarkup(<CaseOpening receipt={receipt} state={state} onWear={() => {}} onClose={() => {}} remaining={2} onNext={() => {}} />);
    expect(render(promoted)).toMatch(/Epic · Tier 1.*Duplicate.*Racket Drive.*Upgraded to level II · total \+\d+(\.\d+)?% item stats.*value="0" max="2".*0\/2 copies toward III/s);
    expect(render(second)).toMatch(/data-kind="progress".*Level II · total \+\d+(\.\d+)?% item stats.*value="1" max="2".*1\/2 copies toward III/s);
    expect(render(second)).toContain('Next case · 2 left');
    expect(render(second)).not.toContain('data-testid="cw-case-wear"');
  });
  it('never promises more strength on a max-level recipient', () => {
    const boxes = Array.from({ length: 12 }, (_, i) => ({ ...won(shirt, i > 0), masteryChest: { version: 1, bonusPpHalf: 0, pricePpHalf: 0 } as const }));
    const state = career(boxes, [shirt]);
    state.archive!.equipmentMastery = 1;
    const html = renderToStaticMarkup(<CaseOpening receipt={boxes[11]!} state={state} onWear={() => {}} onClose={() => {}} />);
    expect(html).toContain('Maximum level · no extra power'); expect(html).not.toContain('<progress');
  });
  it('first earned case shows a real next-court reference and a single explicit wear-and-continue action', () => {
    const receipt = won(shirt), initial = createArchiveCareer(1700000000000, 'sport-stable');
    const state = { ...initial, matchSeq: 1, archive: {...initial.archive!, owned: [shirt], cases: [receipt], equipped: {}} };
    const render = (d: DeltaState) => renderToStaticMarkup(<CaseOpening receipt={receipt} state={d} firstJourney onWear={() => {}} onClose={() => {}} />);
    const html = render(state);
    expect(html).toContain('data-testid="cw-case-court-effect"');
    expect(html).toMatch(/Reference (drive|running|placed-shot spread)/);
    expect(html).toContain('Wear &amp; continue');
    expect(render({...state,archive:{...state.archive,equipped:{jersey:shirt}}})).not.toContain('cw-case-court-effect');
  });
  it('Court Noir keeps the earned receipt facts and exposes the exact reference on demand', () => {
    const receipt = won(shirt), initial = createArchiveCareer(1700000000000, 'sport-stable');
    const state = { ...initial, matchSeq: 1, archive: {...initial.archive!, owned: [shirt], cases: [receipt], equipped: {}} };
    const html = renderToStaticMarkup(<CaseOpening receipt={receipt} state={state} courtNoir firstJourney onWear={() => {}} onClose={() => {}} />);
    expect(html).toContain('data-court-noir-reveal="true"');
    expect(html).toMatch(/<details class="cn-case-numbers"><summary>Court numbers<\/summary><small[^>]+data-testid="cw-case-court-effect"[^>]*>Reference (drive|running|placed-shot spread)/);
    expect(html).toContain('+7 Padel Points');
    expect(html).toContain('Wear &amp; continue');
    expect(html).toMatch(/data-testid="cw-case-done"[^>]*>Keep current kit<\/button>/);
    expect(html).not.toContain('<details class="cn-case-numbers" open');
  });
  it('gives the item, the points and one button to wear it', () => {
    const box = won(shirt), html = renderToStaticMarkup(<CaseOpening receipt={box} state={career([box], [shirt])} onWear={() => {}} onClose={() => {}} />);
    expect(html).toContain('Backyard Rally Jersey'); expect(html).toContain('+7 Padel Points'); expect(html).toContain('data-testid="cw-case-wear"');
    expect(html).toMatch(/data-testid="cw-case-done"[^>]*>Keep current kit<\/button>/);
    const again = won(shirt, true), copy = renderToStaticMarkup(<CaseOpening receipt={again} state={career([again], [shirt])} onWear={() => {}} onClose={() => {}} />);
    expect(copy).not.toContain('cw-case-wear'); expect(copy).toContain('Done');
  });
});
