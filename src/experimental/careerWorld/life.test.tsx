import { renderToStaticMarkup } from 'react-dom/server';
import { beforeAll, describe, expect, it } from 'vitest';
import { incExtension, isIncOp, type IncSave } from '../incrementalV02/extension';
import { hourCents, validInc } from '../incrementalV02/state';
import { MemoryAuthority } from '../liveSettlement/authority';
import type { DeltaState } from '../w19/deltaEngine';
import { newGame, playCareer } from '../../../scripts/economy-pilot/playable';
import { BASE_SEED } from '../../../scripts/economy-pilot/trace';
import { BRANDS, closeDeal, GIFT_AFTER, HOME_THINGS, NO_DEALS, offers, placeThing, settleDeal, signDeal, starsOf, TASKS, thingById, validDeals, validThings, type Deals } from './life';
import { validWorld, type SetFact } from './model';
import { DealCard, HomeShop, ResultDeal, ResultVoice, RoomThings } from './OffCourt';
import { hasThingArt } from './ThingArt';

const ext = incExtension('phase2-200', 2, 'rpg3', true, true, true);
const fact = (seq: number, more: Partial<SetFact> = {}): SetFact => ({ seq, live: false, rival: 'Nora & Sam', won: true, gamesFor: 4, gamesAgainst: 2, champion: false, ranked: false, veteran: false, plan: 'balanced', partner: 'partner_mateo', ...more });
let save: IncSave;
beforeAll(async () => {
  await playCareer(BASE_SEED, 'returning', 'rpg3', 60, 'mixed', s => { save = s; }, [60], .6, 'collector', undefined, false, 2, true, false, { reputation: true, world: true, unified: true });
}, 60_000);
const withCash = (s: IncSave, cents: number): IncSave => ({ ...s, delta: { ...s.delta, athlete: { ...s.delta.athlete, economy: { ...s.delta.athlete.economy, cashCents: s.delta.athlete.economy.cashCents + cents, lifetimeEarnedCents: s.delta.athlete.economy.lifetimeEarnedCents + cents } } } });
const withDeals = (s: IncSave, deals: Deals): IncSave => ({ ...s, inc: { ...s.inc!, world: { ...s.inc!.world!, deals } } });
const cash = (s: IncSave) => s.delta.athlete.economy.cashCents;

describe('sponsor contracts', () => {
  it('waits for the first club title and always offers three different sponsors', async () => {
    const fresh = (await newGame(new MemoryAuthority(), 'rpg3', false, false, 2, true, true, true, true).open(BASE_SEED)).save as IncSave;
    expect(offers(fresh.delta, undefined, 5_000)).toEqual([]);
    for (let round = 0; round < 20; round++) {
      const list = offers(save.delta, { round, kept: {} }, 5_000);
      expect(new Set(list.map(o => o.brand.id)).size).toBe(3);
      expect(list.every(o => o.cents > 0 && o.sets >= o.need + 4)).toBe(true);
      expect(offers(save.delta, { round, kept: {} }, 5_000)).toEqual(list);
    }
  });
  it('gives a contract for one plan the length of the tours that allow that plan once each', () => {
    for (const kept of [0, 3, 15]) for (let round = 0; round < 10; round++) for (const o of offers(save.delta, { round, kept: { rayo: kept, muro: kept, globo: kept } }, 5_000)) {
      // Three wins make a tour, one of them with the plan. At even strength that is about five and a half sets for a mark.
      if (['attack', 'defend', 'steady'].includes(o.task)) expect(o.sets).toBeGreaterThanOrEqual(Math.floor((o.need - 1) * 5.5 + 2));
    }
  });
  it('counts only sets after signing, starts a run again after a loss and ends on time', () => {
    const signed = signDeal(save.delta, NO_DEALS, 5_000, 'rayo')!, at = save.delta.matchSeq;
    expect(settleDeal(signed, at, fact(at))).toBe(signed);
    const row: Deals = { ...signed, now: { ...signed.now!, task: 'row', need: 3, by: at + 6, marks: [] } };
    const play = (won: readonly boolean[]) => won.reduce<Deals>((d, w, i) => settleDeal(d, at + i + 1, fact(at + i + 1, { won: w }))!, row);
    expect(play([true, true, false]).now!.marks).toEqual([]);
    expect(play([true, true, false, true, true, true]).now!.end).toBe('kept');
    expect(play([true, true, false, true, true, false]).now!.end).toBe('missed');
    // A set without evidence uses up its place and marks nothing.
    expect(settleDeal({ ...row, now: { ...row.now!, by: at + 1 } }, at + 1, undefined)!.now!.end).toBe('missed');
  });
  it('reads each task from the settled set', () => {
    const says = (id: keyof typeof TASKS, more: Partial<SetFact>) => TASKS[id].mark(fact(9, more));
    expect([says('attack', { plan: 'net_pressure' }), says('attack', {}), says('defend', { plan: 'patient_defense' }), says('steady', {})]).toEqual(['9', undefined, '9', '9']);
    expect([says('clean', { gamesAgainst: 1 }), says('clean', { gamesAgainst: 2 }), says('live', { live: true }), says('live', {})]).toEqual(['9', undefined, '9', undefined]);
    expect([says('pairs', {}), says('duo', {}), says('pairs', { won: false })]).toEqual(['Nora & Sam', 'partner_mateo', undefined]);
  });
  it('pays a kept contract exactly once and nothing for a missed one', () => {
    const signed = ext.act!(save, { op: 'world-deal', brand: offers(save.delta, undefined, hourCents(save.inc!, save.delta))[0]!.brand.id }) as IncSave, now = signed.inc!.world!.deals!.now!;
    expect(cash(signed)).toBe(cash(save));
    expect(ext.act!(signed, { op: 'world-deal', brand: null })).toBeNull(); // Not dropped before a set is played.
    expect(ext.act!(signed, { op: 'world-deal', brand: 'rayo' })).toBeNull();
    const kept = withDeals(signed, { round: 0, kept: {}, now: { ...now, from: now.from - 5, by: now.by - 5, marks: Array.from({ length: now.need }, (_, i) => String(i + 1)), end: 'kept' } });
    const paid = ext.act!(kept, { op: 'world-deal', brand: null }) as IncSave;
    expect(cash(paid) - cash(kept)).toBe(now.cents);
    expect(paid.inc!.world!.deals).toEqual({ round: 1, kept: { [now.brand]: 1 } });
    expect(ext.act!(paid, { op: 'world-deal', brand: null })).toBeNull();
    expect(validInc(paid.inc, paid.delta, 2, 'rpg3')).toBe(true);
    const missed = withDeals(signed, { round: 0, kept: {}, now: { ...now, from: now.from - 5, by: now.by - 5, end: 'missed' } }), over = ext.act!(missed, { op: 'world-deal', brand: null }) as IncSave;
    expect([cash(over) - cash(missed), over.inc!.world!.deals]).toEqual([0, { round: 1, kept: {} }]);
  });
  it('asks and pays more of a sponsor that knows the player, and refuses damaged contracts', () => {
    const at = (kept: number) => offers(save.delta, { round: 0, kept: { rayo: kept } }, 50_000)[0]!;
    expect([starsOf(0), starsOf(3), starsOf(30)]).toEqual([0, 2, 5]);
    expect([at(3).need - at(0).need, at(15).need - at(0).need]).toEqual([1, 2]);
    expect(at(3).cents).toBeGreaterThan(at(0).cents);
    const good = signDeal(save.delta, NO_DEALS, 5_000, 'rayo')!, seq = save.delta.matchSeq;
    expect(validDeals(good, seq)).toBe(true);
    for (const bad of [{ ...good, round: -1 }, { ...good, kept: { nike: 1 } }, { round: 1, kept: { rayo: 2 } }, { ...good, now: { ...good.now!, end: 'kept' } }, { ...good, now: { ...good.now!, cents: 0 } }, { ...good, now: { ...good.now!, from: seq + 1 } }]) expect(validDeals(bad, seq)).toBe(false);
    expect(closeDeal(good).kept).toEqual({});
  });
});

describe('things for the home', () => {
  it('are all drawn, and every sponsor has its own', () => {
    expect(HOME_THINGS.every(t => hasThingArt(t.id))).toBe(true);
    expect(BRANDS.every(b => thingById(b.gift)?.from === b.id)).toBe(true);
    expect(new Set(HOME_THINGS.map(t => t.id)).size).toBe(HOME_THINGS.length);
  });
  it('are bought once with the exact price, shown at once, and put away for free', () => {
    const rich = withCash(save, 1_000_000), dog = thingById('dog')!, home = ext.act!(rich, { op: 'world-thing', id: 'dog' }) as IncSave;
    expect(cash(rich) - cash(home)).toBe(dog.cents);
    expect(home.inc!.world!.things).toEqual({ own: ['dog'], show: { pet: 'dog' } });
    // Not part of the refundable money of the home itself.
    expect([home.inc!.spentCents, home.inc!.tier, home.inc!.local]).toEqual([rich.inc!.spentCents, rich.inc!.tier, rich.inc!.local]);
    const away = ext.act!(home, { op: 'world-thing', id: 'dog' }) as IncSave, again = ext.act!(away, { op: 'world-thing', id: 'dog' }) as IncSave;
    expect([away.inc!.world!.things!.show, again.inc!.world!.things!.show, cash(again)]).toEqual([{}, { pet: 'dog' }, cash(home)]);
    expect(validInc(again.inc, again.delta, 2, 'rpg3')).toBe(true);
    expect((ext.reconcile!(again) as IncSave).inc!.world!.things).toEqual(again.inc!.world!.things);
  });
  it('cannot be bought without the money, and a gift only comes from its sponsor', () => {
    expect(ext.act!(save, { op: 'world-thing', id: 'duck' })).toBeNull();
    expect(ext.act!(save, { op: 'world-thing', id: 'throne' })).toBeNull();
    expect(placeThing(save.delta, undefined, { round: 9, kept: { rayo: GIFT_AFTER - 1 } }, 'fridge')).toBeNull();
    expect(placeThing(save.delta, undefined, { round: 9, kept: { rayo: GIFT_AFTER } }, 'fridge')).toEqual({ things: { own: [], show: { floor: 'fridge' } }, cents: 0 });
    for (const bad of [{ own: ['dog', 'dog'], show: {} }, { own: ['fridge'], show: {} }, { own: [], show: { pet: 'dog' } }, { own: ['dog'], show: { wall: 'dog' } }]) expect(validThings(bad, undefined)).toBe(false);
    expect([isIncOp({ op: 'world-thing', id: 3 }), isIncOp({ op: 'world-deal' }), isIncOp({ op: 'world-deal', brand: null })]).toEqual([false, false, true]);
  });
  it('opens a save from before these fields unchanged', () => {
    const { deals: _d, things: _t, slump: _s, said: _v, ...old } = save.inc!.world!;
    expect(validWorld(old, save.delta.matchSeq)).toBe(true);
  });
});

describe('screens', () => {
  const html = (node: React.ReactNode) => renderToStaticMarkup(<>{node}</>);
  it('shows three offers, the way of a signed one and the money of a kept one', () => {
    const state: DeltaState = { ...save.delta, draft: null }, inc = save.inc!, act = () => true;
    expect(html(<DealCard state={state} inc={inc} act={act} />).match(/data-testid="cw-deal-(rayo|muro|globo|doble|pista)"/g)).toHaveLength(3);
    const deals = signDeal(state, undefined, 5_000, 'rayo') ?? signDeal(state, undefined, 5_000, 'globo')!, world = { ...inc.world!, deals };
    expect(html(<DealCard state={state} inc={{ ...inc, world }} act={act} />)).not.toContain('cw-deal-drop');
    const done = { ...world, deals: { ...deals, now: { ...deals.now!, from: 1, end: 'kept' as const } } };
    expect(html(<DealCard state={state} inc={{ ...inc, world: done }} act={act} />)).toContain('cw-deal-collect');
    expect(html(<ResultDeal world={done} />)).toContain('Contract kept');
  });
  it('puts the chosen things into the room and lists every thing in the sheet', () => {
    const world = { ...save.inc!.world!, things: { own: ['dog', 'neon'], show: { pet: 'dog', wall: 'neon' } } };
    const room = html(<RoomThings tier={3} world={world} disabled={false} onShop={() => undefined} />);
    expect([room.includes('Smash the dog'), room.includes('Neon ball'), room.includes('cw-room-floor'), room.includes('cw-room-shop')]).toEqual([true, true, false, true]);
    expect(html(<HomeShop state={save.delta} inc={{ ...save.inc!, world }} act={() => true} onClose={() => undefined} />).match(/data-testid="cw-shop-(?!do"|pick)[a-z]+"/g)).toHaveLength(HOME_THINGS.length);
  });
  it('lets one person speak about the last set only', () => {
    const world = save.inc!.world!, said = [world.seq, 'inches', 0, 1] as const;
    expect(html(<ResultVoice state={save.delta} world={{ ...world, said }} partner="partner_sofia" />)).toContain('data-by="partner"');
    expect(html(<ResultVoice state={save.delta} world={{ ...world, said }} partner="partner_sofia" />)).toContain('Sofia');
    expect(html(<ResultVoice state={save.delta} world={{ ...world, said }} />)).toBe('');
    expect(html(<ResultVoice state={save.delta} world={{ ...world, said }} partner="unknown" />)).toBe('');
    expect(html(<ResultVoice state={save.delta} world={{ ...world, said: [world.seq - 1, 'inches', 0, 1] }} />)).toBe('');
  });
});
