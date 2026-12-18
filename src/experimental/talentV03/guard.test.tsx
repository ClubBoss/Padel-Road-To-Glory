import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { allocate, creditSet, freshRpg, learnAngle, toggleAngle } from '../../lib/legacies/progression';
import { createArchiveCareer } from '../v10g/sportFirst';
import { inc2CareerDb } from '../incrementalV02/flag';
import { TalentWorkbench } from './TalentWorkbench';
import { allocatePreviewNode, freshTalentBuildV1, previewFitsCareer, respecTalentBetweenMatches,
  saveIsolatedTalentPreview, storageKeyForTalentPreview, talentScope } from './planner';

const base = createArchiveCareer(1000, 'sport-stable');
const delta = { ...base, athlete: { ...base.athlete, axes: { power: 7, agility: 7, control: 7 } } };
const one = creditSet(freshRpg(), {id:'first', won:false});
const two = creditSet(one, {id:'second', won:true});
const parent = allocatePreviewNode(freshTalentBuildV1(), 'fire_heavy_contact', one, delta);
const learned = allocatePreviewNode(parent, 'fire_bandeja_bite', two, delta);
const scope = talentScope('career', delta);
const key = storageKeyForTalentPreview(scope);
afterEach(() => vi.unstubAllGlobals());

describe('isolated career preview', () => {
  it('keeps actual career identity stable through matches but not reset or route changes', () => {
    expect(talentScope('career', {...delta, matchSeq: delta.matchSeq+1})).toBe(scope);
    expect(talentScope('career', createArchiveCareer(1001, 'sport-stable'))).not.toBe(scope);
    const query = '?finish=1&beta=1&living=1&integrity=1&legacies=1&convergence=1&closure=1&experience=1&quickwins=1&premium2=1&complete=1&grand=1&floors=1&wave1=1&continuous=1&next=1&follow=1&journeys=1&outcomes=1&inc2=1';
    expect(talentScope(inc2CareerDb(query), delta)).not.toBe(talentScope(inc2CareerDb(query+'&inc2eco=v2'), delta));
    expect(storageKeyForTalentPreview('career')).not.toBe(key);
  });

  it('rejects earned budget decline, lost parents/stats and impossible learned state without breaking respec', () => {
    expect(learned.equippedIds).toEqual(['fire_bandeja_bite']);
    expect(previewFitsCareer(learned, two, delta)).toBe(true);
    expect(previewFitsCareer(learned, one, delta)).toBe(false);
    expect(previewFitsCareer({...learned, allocatedIds:learned.learnedIds}, two, delta)).toBe(false);
    expect(previewFitsCareer({...learned, learnedIds:[], equippedIds:[]}, two, delta)).toBe(false);
    expect(previewFitsCareer(learned, two, {...delta, athlete:{ ...delta.athlete, axes:{...delta.athlete.axes,power:5} }})).toBe(false);
    const inactive = respecTalentBetweenMatches(learned, delta);
    expect(previewFitsCareer(inactive, two, delta)).toBe(true);
    expect(previewFitsCareer(inactive, one, delta)).toBe(false);
  });

  it('declines stale writes, never promotes invalid state and preserves future data on both load and edit', () => {
    const store = new Map<string,string>();
    vi.stubGlobal('localStorage', { getItem:(k:string)=>store.get(k)??null, setItem:(k:string,v:string)=>store.set(k,v) });
    const render = () => renderToStaticMarkup(<TalentWorkbench storageNamespace="career" delta={delta} rpg={one} disabled={false} ru={false} act={()=>{}}/>);
    store.set(storageKeyForTalentPreview('career'), JSON.stringify(learned));
    expect(render()).not.toContain('t3-invalid-hold');
    expect(saveIsolatedTalentPreview(scope, parent, null)).toBe(true);
    expect(saveIsolatedTalentPreview(scope, learned, null)).toBe(false);
    store.set(key, JSON.stringify(learned));
    expect(render()).toContain('t3-invalid-hold');
    const future = '{"version":2,"extra":"keep"}';
    store.set(key, future);
    expect(render()).toContain('t3-future-hold');
    expect(saveIsolatedTalentPreview(scope, parent, JSON.stringify(learned))).toBe(false);
    expect(saveIsolatedTalentPreview(scope, parent, future)).toBe(false);
    expect(store.get(key)).toBe(future);
  });
});

it('identifies the actual Soft Angle state separately from the isolated concept workbench', () => {
  const render = (rpg = one, ru = false) => renderToStaticMarkup(
    <TalentWorkbench storageNamespace="career" delta={delta} rpg={rpg} disabled={false} ru={ru} act={()=>{}} />);
  expect(render()).toMatch(/data-live-technique="locked"[^>]*>[\s\S]*?Soft Angle[\s\S]*?Locked/);
  const learnedAngle = learnAngle(allocate(two, "control"));
  expect(render(learnedAngle, true)).toMatch(/data-live-technique="learned"[^>]*>[\s\S]*?Мягкий угол[\s\S]*?Изучен · не оснащён/);
  expect(render(toggleAngle(learnedAngle))).toMatch(/data-live-technique="equipped"[^>]*>[\s\S]*?Soft Angle[\s\S]*?Equipped/);
  expect(render()).toContain('data-testid="t3-live-soft-angle-btn"');
  expect(render()).toContain('data-testid="t3-preview-tp"');
  expect(render()).toContain('data-testid="t3-remaining-gate"');
  expect(render()).toContain('data-testid="t3-closest-route"');
  expect(render(one, true)).toContain('Ближайший узел');
});

it('offers a Clubhouse focus link to the existing live action without turning it into a second mutation', () => {
  const html = renderToStaticMarkup(<TalentWorkbench storageNamespace="career" delta={delta} rpg={one}
    disabled={false} ru={false} act={()=>{}} />);
  expect(html).toContain('class="t3-club-review"');
  expect(html).toContain('Review technique');
  expect(html.match(/data-testid="t3-live-soft-angle-btn"/g)).toHaveLength(1);
});

it('bounds Soft Angle to the equipped Live path and treats a prepared set as already fixed', () => {
  const ready = learnAngle(allocate(two, 'control'));
  const render = (rpg = ready, ru = false, state = delta) => renderToStaticMarkup(<TalentWorkbench
    delta={state} rpg={rpg} disabled={false} ru={ru} act={()=>{}} />);
  expect(render()).toContain('Equip to use in new Live career sets. Quick is unchanged.');
  expect(render(toggleAngle(ready), true)).toContain('Оснащён для новых Live-сетов карьеры. Быстрый результат не меняется.');
  const prepared = render(ready, false, {...delta,draft:{rivalName:'Mia & Leo'}} as typeof delta);
  expect(prepared).toContain('This prepared set keeps its saved technique.');
  expect(prepared).toMatch(/data-testid="t3-live-soft-angle-btn"[^>]*disabled=""/);
  expect(render()).not.toContain('t3-return-preview');
});
