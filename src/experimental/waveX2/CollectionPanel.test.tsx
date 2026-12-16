import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { equipArchiveModel } from '../bplus/archive';
import { createArchiveCareer } from '../v10g/sportFirst';
import { prepareDeltaMatch } from '../w19/deltaEngine';
import { CollectionPanel } from './CollectionPanel';

const owned = '1:racket:rare';
const missing = '1:racket:epic';
const locked = '2:racket:common';
const fresh = createArchiveCareer(1796800400000, 'sport-stable');
// Synthetic authored ownership only. Match preparation uses the actual engine.
const inventory = { ...fresh, archive: { ...fresh.archive!, owned: [...fresh.archive!.owned, owned] as NonNullable<typeof fresh.archive>['owned'] } };
const prepared = prepareDeltaMatch(inventory, false, 'balanced');
const equipTag = (html: string) => html.match(/<button\b[^>]*data-testid="wx-col-equip"[^>]*>/)?.[0];

describe.each([false, true])('CollectionPanel living=%s', living => {
  it.each([false, true])('describes only real match locks, ru=%s', ru => {
    const model = (state: typeof fresh, picked: Parameters<typeof CollectionPanel>[0]['initialPicked'] = owned, disabled = false) =>
      renderToStaticMarkup(<CollectionPanel reveal living={living} state={state} ru={ru} disabled={disabled}
        t={(en, local) => ru ? local : en} onEquip={() => {}} initialOpen initialPicked={picked} />);
    const reason = ru ? 'Завершите или отмените сет, чтобы сменить экипировку.' : 'Finish or cancel this set before changing gear.';
    expect(prepared.draft).toBeTruthy();
    const waiting = model(prepared);
    expect(equipTag(waiting)).toMatch(/\bdisabled=""/);
    expect(waiting).toContain(reason);

    const available = model(inventory);
    expect(equipTag(available)).toBeDefined();
    expect(equipTag(available)).not.toContain('disabled');
    expect(available).not.toContain(reason);
    const globallyDisabled = model(inventory, owned, true);
    expect(equipTag(globallyDisabled)).toMatch(/\bdisabled=""/);
    expect(globallyDisabled).not.toContain(reason);

    const equipped = equipArchiveModel(inventory, owned, inventory.archive.revision);
    expect(equipped.archive?.equipped.racket).toBe(owned);
    for (const html of [model(prepared, missing), model(prepared, locked), model(prepareDeltaMatch(equipped, false, 'balanced'))]) {
      expect(equipTag(html)).toBeUndefined();
      expect(html).not.toContain(reason);
    }
  });
});
