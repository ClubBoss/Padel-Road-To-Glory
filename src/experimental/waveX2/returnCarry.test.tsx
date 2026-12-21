import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { DeltaState } from '../w19/deltaEngine';
import { mirrorReturnCarry, restoreReturnCarry, returnNotice } from './returnCarry';
import { ReturnCarryNotice } from './ReturnCarryNotice';
import { NextSetLedger, nextSetLedger } from './NextSetLedger';

class Mem implements Storage {
  private m = new Map<string, string>();
  get length() { return this.m.size; }
  clear() { this.m.clear(); }
  getItem(k: string) { return this.m.get(k) ?? null; }
  key(i: number) { return [...this.m.keys()][i] ?? null; }
  removeItem(k: string) { this.m.delete(k); }
  setItem(k: string, v: string) { this.m.set(k, String(v)); }
}
const NS = 'ns';
const prep = { career: 7, seq: 28, frontier: 4, rival: 'Santi & Clara', champion: false, development: 'live', plan: 'net_pressure', side: 'right' } as const;
const state = (over: Partial<DeltaState> = {}) => ({ athlete: { createdAtMs: 7 }, matchSeq: 28, cleared: 4, ...over }) as DeltaState;
const tEn = (en: string) => en;
const tRu = (_: string, ru: string) => ru;

describe('return carry (navigation hints survive closing the app)', () => {
  it('mirrors tab-local hints, restores them only into a fresh session, and forgets cleared ones', () => {
    const tab = new Mem(), durable = new Mem();
    tab.setItem(NS + ':rematch-preparation-v1', JSON.stringify(prep));
    tab.setItem(NS + ':late-earth-review-v1', '{"x":1}');
    tab.setItem(NS + ':unrelated', 'keep-out');
    mirrorReturnCarry(NS, tab, durable);
    const fresh = new Mem();
    expect(restoreReturnCarry(NS, fresh, durable)).toEqual(prep);
    expect(fresh.getItem(NS + ':late-earth-review-v1')).toBe('{"x":1}');
    expect(fresh.getItem(NS + ':unrelated')).toBeNull();
    // An existing tab-local hint is never overwritten.
    const busy = new Mem();
    busy.setItem(NS + ':rematch-preparation-v1', JSON.stringify({ ...prep, rival: 'Bruno & Alba' }));
    expect(restoreReturnCarry(NS, busy, durable)).toBeUndefined();
    expect(JSON.parse(busy.getItem(NS + ':rematch-preparation-v1')!).rival).toBe('Bruno & Alba');
    // Cleared or used: the carry goes too.
    mirrorReturnCarry(NS, new Mem(), durable);
    expect(restoreReturnCarry(NS, new Mem(), durable)).toBeUndefined();
  });

  it('rejects a malformed carry instead of restoring part of it', () => {
    const durable = new Mem();
    durable.setItem(NS + ':return-carry-v1', JSON.stringify({ version: 1, entries: { ':save-slot': 'x' } }));
    const tab = new Mem();
    expect(restoreReturnCarry(NS, tab, durable)).toBeUndefined();
    expect(tab.length).toBe(0);
  });

  it('explains a kept or stale plan once, never for another career', () => {
    expect(returnNotice(state(), prep, true)).toMatchObject({ status: 'kept', rival: 'Santi & Clara', plan: 'net_pressure', side: 'right' });
    expect(returnNotice(state({ matchSeq: 29 }), prep, false)).toMatchObject({ status: 'stale', reason: 'set-played' });
    expect(returnNotice(state({ cleared: 3 }), prep, false)).toMatchObject({ status: 'stale', reason: 'career-moved' });
    expect(returnNotice(state(), prep, false)).toMatchObject({ status: 'stale', reason: 'unavailable' });
    expect(returnNotice(state({ athlete: { createdAtMs: 8 } } as never), prep, false)).toBeUndefined();
    expect(returnNotice(state(), { ...prep, champion: true }, true)).toBeUndefined();
  });

  it('says nothing started, spent or equipped (EN/RU)', () => {
    const kept = renderToStaticMarkup(<ReturnCarryNotice notice={returnNotice(state(), prep, true)!} ru={false} t={tEn} onDismiss={() => {}} />);
    expect(kept).toContain('Still prepared: vs Santi &amp; Clara · Net pressure · receive from the right');
    expect(kept).toContain('Nothing has started.');
    const stale = renderToStaticMarkup(<ReturnCarryNotice notice={returnNotice(state({ matchSeq: 29 }), prep, false)!} ru t={tRu} onDismiss={() => {}} />);
    expect(stale).toContain('Сохранённый план больше не действует');
    expect(stale).toContain('с тех пор уже сыгран сет');
    expect(stale).toContain('Ничего не запущено, не потрачено и не надето');
  });
});

describe('next set ledger', () => {
  it('separates one-set choices, worn gear, permanent growth and running training', () => {
    const s = { athlete: { axes: { power: 4, agility: 6, control: 11 } },
      archive: { equipped: { shoes: '4:shoes:common' } }, development: { home: { axis: 'agility', remainingMs: 41_500, paused: false, effort: 12 }, effort: { power: 0, agility: 5, control: 0 } } } as unknown as DeltaState;
    const rows = nextSetLedger(s, undefined, 'net_pressure', 'right');
    expect(rows.kit.agility).toBeGreaterThan(0);
    expect(rows.training).toMatchObject({ kind: 'home', axis: 'agility', remainingMs: 41_500 });
    const html = renderToStaticMarkup(<NextSetLedger rows={rows} ru={false} t={tEn} />);
    expect(html).toContain('Only this set: Net pressure · receive right');
    expect(html).toContain('Base attributes, permanent: Power 4 · Agility 6 · Control 11');
    expect(html).toContain('42s left');
    expect(html).toContain('then +12 effort (now 5/');
    expect(html).toContain('only a rise before you start counts here');
    const ru = renderToStaticMarkup(<NextSetLedger rows={nextSetLedger({ ...s, development: {} } as DeltaState, undefined, 'balanced')} ru t={tRu} />);
    expect(ru).toContain('Только этот сет: Баланс · обычная сторона');
    expect(ru).toContain('Тренировка не идёт');
    expect(ru).toContain('постоянному базовому очку');
  });
});
