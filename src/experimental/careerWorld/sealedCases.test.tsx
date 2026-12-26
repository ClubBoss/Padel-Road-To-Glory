import { existsSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { ArchiveCase } from '../bplus/archive';
import type { DeltaState } from '../w19/deltaEngine';
import { CaseHero, CaseOpening, CaseRow } from './CaseOpening';
import { openCase, readNote, sealedIn, veiled } from './sealedCases';

const shirt = '1:jersey:common', shoes = '1:shoes:rare';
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
  it('gives the item, the points and one button to wear it', () => {
    const box = won(shirt), html = renderToStaticMarkup(<CaseOpening receipt={box} state={career([box], [shirt])} onWear={() => {}} onClose={() => {}} />);
    expect(html).toContain('Backyard Rally Jersey'); expect(html).toContain('+7 Padel Points'); expect(html).toContain('data-testid="cw-case-wear"');
    const again = won(shirt, true), copy = renderToStaticMarkup(<CaseOpening receipt={again} state={career([again], [shirt])} onWear={() => {}} onClose={() => {}} />);
    expect(copy).not.toContain('cw-case-wear'); expect(copy).toContain('Done');
  });
});
