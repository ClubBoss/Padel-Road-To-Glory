import { existsSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { ArchiveCase } from '../bplus/archive';
import type { DeltaState } from '../w19/deltaEngine';
import { createArchiveCareer } from '../v10g/sportFirst';
import { CaseHero, CaseOpening, CaseRow, CaseSaved, caseRevealPages, compactCaseReveal, confirmCaseWear } from './CaseOpening';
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
    const html = renderToStaticMarkup(<CaseSaved count={3} onOpen={() => {}} />);
    expect(html).toContain('3 waiting at Home');
    // One tap opens it on Result, and nothing asks for that tap (Elmar's yes to daily cases, 30 Dec).
    expect(html.match(/<button/g)).toHaveLength(1); expect(html).toContain('data-testid="cw-case-saved"');
    expect(renderToStaticMarkup(<CaseSaved count={3} today={{ used: 2, of: 5 }} onOpen={() => {}} />)).toContain('2/5 rewarded wins today');
    const complete = renderToStaticMarkup(<CaseSaved count={5} today={{ used: 5, of: 5 }} onOpen={() => {}} />);
    expect(complete).toContain('Daily cases complete · milestones still earned');
    expect(complete.match(/<button/g)).toHaveLength(1);
    expect(complete).not.toContain('5/5 rewarded wins today');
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
    expect(render(promoted)).toMatch(/Epic · Tier 1.*Duplicate.*Racket Drive.*Upgraded to Level 2 · total \+\d+(\.\d+)?% item stats.*value="0" max="2".*0\/2 copies toward Level 3/s);
    expect(render(second)).toMatch(/data-kind="progress".*Level 2 · total \+\d+(\.\d+)?% item stats.*value="1" max="2".*1\/2 copies toward Level 3/s);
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


describe('an earned case choice waits for the actual wear write', () => {
  it('allows a single write while busy, stays on a failed save, and closes the first journey only after a confirmed success', async () => {
    const lock={current:false}, pending=vi.fn(), failed=vi.fn(), close=vi.fn();
    let resolve!: (ok:boolean)=>void;
    const write=vi.fn(()=>new Promise<boolean>(ok=>{resolve=ok;}));
    const first=confirmCaseWear(shirt,write,lock,pending,failed,close);
    expect(lock.current).toBe(true);expect(pending).toHaveBeenCalledWith(true);expect(failed).toHaveBeenCalledWith(false);
    await confirmCaseWear(shoes,write,lock,pending,failed,close);
    expect(write).toHaveBeenCalledExactlyOnceWith(shirt);expect(close).not.toHaveBeenCalled();
    resolve(false);await first;
    expect(lock.current).toBe(false);expect(failed).toHaveBeenLastCalledWith(true);expect(close).not.toHaveBeenCalled();
    const retry=confirmCaseWear(shirt,write,lock,pending,failed,close);
    expect(failed).toHaveBeenLastCalledWith(false);resolve(true);await retry;
    expect(close).toHaveBeenCalledTimes(1);expect(pending).toHaveBeenLastCalledWith(false);
  });
  it('keeps later case summaries intact after success and catches a rejected wear write', async () => {
    const lock={current:false},pending=vi.fn(),failed=vi.fn();
    await confirmCaseWear(shirt,()=>Promise.reject(new Error('write rejected')),lock,pending,failed);
    expect(failed).toHaveBeenLastCalledWith(true);expect(lock.current).toBe(false);
    await confirmCaseWear(shirt,()=>Promise.resolve(true),lock,pending,failed);
    expect(failed).toHaveBeenLastCalledWith(false);expect(pending).toHaveBeenLastCalledWith(false);
  });
  it('shows a single primary Wear and continue choice even with a banked unopened case, and names Keep current kit', () => {
    const box=won(shirt),html=renderToStaticMarkup(<CaseOpening courtNoir firstJourney receipt={box} state={career([box],[shirt])} onWear={()=>{}} onClose={()=>{}} remaining={1} onNext={()=>{}}/>);
    expect(html).toMatch(/class="x2-cta is-block" data-testid="cw-case-wear"/);
    expect(html).toMatch(/class="cw-case-next-secondary" data-testid="cw-case-next"[^>]*>Next case · 1 left/);
    expect(html).toMatch(/data-testid="cw-case-done"[^>]*>Keep current kit<\/button>/);
    const worn=renderToStaticMarkup(<CaseOpening courtNoir receipt={box} state={career([box],[shirt],{jersey:shirt})} onWear={()=>{}} onClose={()=>{}} remaining={1} onNext={()=>{}}/>);
    expect(worn).toContain('On you now');expect(worn).toMatch(/class="x2-cta is-block" data-testid="cw-case-next"/);expect(worn).not.toContain('cw-case-wear');
  });
  it('uses the same cumulative exact model Merge thresholds as catalogue and workshop in Court Noir earned receipts', () => {
    const mastery=(duplicate:boolean)=>({...won(shirt,duplicate),masteryChest:{version:1 as const,bonusPpHalf:0,pricePpHalf:0}});
    const boxes=[mastery(false),mastery(true),mastery(true),mastery(true)],state=career(boxes,[shirt]);state.archive!.equipmentMastery=1;
    const render=(receipt:ArchiveCase)=>renderToStaticMarkup(<CaseOpening courtNoir receipt={receipt} state={state} onWear={()=>{}} onClose={()=>{}}/>);
    expect(render(boxes[1]!)).toMatch(/data-level="2" data-kind="promoted".*value="1" max="3".*1\/3 exact copies toward Level 3/s);
    expect(render(boxes[2]!)).toMatch(/data-level="2" data-kind="progress".*value="2" max="3".*2\/3 exact copies toward Level 3/s);
    expect(render(boxes[3]!)).toMatch(/data-level="3" data-kind="promoted".*value="3" max="6".*3\/6 exact copies toward Level 4/s);
  });
});

it('marks only a new single V7 item for the larger presentation, never an upgrade-copy summary',()=>{
  const box=won(shirt);
  const newbie={...career([box],[shirt]),archive:{...career([box],[shirt]).archive!,rarityPoolV1:7 as const}};
  const render=(receipt:ArchiveCase,state:DeltaState)=>renderToStaticMarkup(<CaseOpening courtNoir receipt={receipt} state={state} onWear={()=>{}} onClose={()=>{}}/>);
  expect(render(box,newbie)).toContain('data-v7-single-prize="true"');
  expect(render(won(shirt,true),newbie)).not.toContain('data-v7-single-prize="true"');
  expect(render(box,career([box],[shirt]))).not.toContain('data-v7-single-prize="true"');
});

describe('routine V7 case presentation', () => {
  const ordinary = (id: string, extra = {}) => ({
    ...won(id), milestone: 'win:0:2', ...extra,
  }) as ArchiveCase;
  it('consolidates only ordinary single Common and Rare V7 receipts without changing the receipt pages', () => {
    const common = ordinary('r:wristband:common:swift');
    const rare = ordinary('r:racket:rare:drive', {kind:'daily', day:20});
    expect(compactCaseReveal(common,7)).toBe(true);
    expect(compactCaseReveal(rare,7)).toBe(true);
    expect(compactCaseReveal(common,6)).toBe(false);
    expect(compactCaseReveal(common,undefined)).toBe(false);
    expect(compactCaseReveal(common,7,true)).toBe(false);
    expect(caseRevealPages(common)).toEqual([{kind:'item',index:0},{kind:'cash'},{kind:'pp'},{kind:'summary'}]);
  });
  it('keeps the full milestone, Epic+, multi-item and exceptional bonus rituals', () => {
    const common = ordinary('r:wristband:common:swift');
    for (const milestone of ['milestone:first-win','milestone:title:1','milestone:cup:municipal']) {
      expect(compactCaseReveal({...common,kind:'earned',milestone},7)).toBe(false);
    }
    for (const id of ['r:shoes:epic:sprint','r:shorts:mythic:stride','r:shoes:legendary:tempo','r:racket:ultra:drive']) {
      expect(compactCaseReveal(ordinary(id),7)).toBe(false);
    }
    expect(compactCaseReveal({...common,draws:[...common.draws,...common.draws]},7)).toBe(false);
    expect(compactCaseReveal({...common,draws:[{...common.draws[0]!,protection:'target-pity'}]},7)).toBe(false);
    expect(compactCaseReveal({...common,rarityTarget:{id:common.draws[0]!.id,steps:1,progress:0,reward:true}},7)).toBe(false);
  });
  it('keeps exact single-reward values and explicit equip or keep actions in the compact summary', () => {
    const box=ordinary('r:wristband:common:swift');
    const state=career([box],[box.draws[0]!.id]);
    state.archive!.rarityPoolV1=7;
    const html=renderToStaticMarkup(<CaseOpening courtNoir receipt={box} state={state} onWear={()=>{}} onClose={()=>{}}/>);
    expect(html).toContain('data-compact-reveal="true"');
    expect(html).toContain('data-model="r:wristband:common:swift"');
    expect(html).toContain('+$0.25');
    expect(html).toContain('aria-label="+7 Padel Points"');
    expect(html).toContain('Wear &amp; continue');
    expect(html).toContain('Keep current kit');
    expect(html).not.toContain('cn-case-steps');
  });
});
