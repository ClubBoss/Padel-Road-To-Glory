import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { earnedSp, freshRpg, LONG_ATHLETE_THRESHOLDS, type RpgState } from '../../lib/legacies/progression';
import { respecPriceCents, respecRanks, respecSetsLeft, RESPEC_COOLDOWN_SETS, RESPEC_CENTS_PER_SET, validRebuildReceipt } from '../../lib/legacies/specializationRebuild';
import { TECHNIQUE_PROFILE_V1 } from '../athleteMastery9/techniqueRegistryV1';
import { nextPrime, primeLevel, primeProjection, primeThreshold, PRIME_FORM_CAP, PRIME_TRAINING_CAP } from './athletePrime';
import { chestPPReturn, collectionSetPP, COLLECTION_PP_CAP } from './economyPolicy';
import { npcPopulation, npcRating, NPC_COUNT, winChance } from './npcWorld';
import { recordWorld, simulateWorld, WEEK_SETS, PLAYER, type WorldJournal } from './worldAscent';
import { worldGoal } from './copy';
import { LongTermProvider } from './context';
import { WorldCard } from './WorldCard';

const en = (a: string) => a;
const athlete = (xp: number, ranks = { power: 1, agility: 1, control: 4, endurance: 0 }): RpgState =>
  ({ ...freshRpg(), athleteDevelopmentV1: 3, xp, ranks, sets: 400 } as RpgState);
const lv100 = LONG_ATHLETE_THRESHOLDS[LONG_ATHLETE_THRESHOLDS.length - 1]!;

describe('Mission 1 · prime levels: a soft ceiling on the one XP total', () => {
  it('starts after Lv 100, never ends, and each level needs more XP than the last', () => {
    expect(primeLevel(athlete(lv100 - 1))).toBe(0);
    expect(primeLevel(athlete(lv100))).toBe(0);
    expect(primeLevel(athlete(primeThreshold(1)))).toBe(1);
    expect(primeLevel(athlete(primeThreshold(40) + 1))).toBe(40);
    const steps = [1, 2, 10, 40, 80].map(k => primeThreshold(k) - primeThreshold(k - 1));
    expect(steps).toEqual([...steps].sort((a, b) => a - b));
    expect(new Set(steps).size).toBe(steps.length);
    expect(nextPrime(athlete(primeThreshold(3) + 5))).toMatchObject({ level: 4, into: 5 });
  });
  it('mints no development point', () => {
    expect(earnedSp(athlete(primeThreshold(200)))).toBe(earnedSp(athlete(lv100)));
  });
  it('projects a bounded, diminishing form that follows the athlete’s specialization', () => {
    const axes = { power: 30, agility: 30, control: 30 };
    const at = (k: number) => primeProjection(athlete(primeThreshold(k)), axes, { power: 1e9, agility: 1e9, control: 1e9 });
    const gains = [1, 10, 40, 100].map(k => at(k).total.control - at(k - 1).total.control);
    expect(gains[0]).toBeGreaterThan(gains[1]!);
    expect(gains[1]).toBeGreaterThan(gains[2]!);
    expect(gains[2]).toBeGreaterThan(gains[3]!);
    const far = at(5000);
    for (const v of Object.values(far.total)) expect(v).toBeLessThanOrEqual(PRIME_FORM_CAP + PRIME_TRAINING_CAP);
    expect(at(30).lead).toBe('control');
    expect(at(30).form.control).toBeGreaterThan(at(30).form.power);
    // Home training beyond the cap counts only for an attribute that is at the cap.
    expect(primeProjection(athlete(primeThreshold(5)), { power: 29, agility: 30, control: 30 }, { power: 5000 }).training.power).toBe(0);
  });
});

describe('Mission 1 · repeatable specialization rebuild', () => {
  const base = (sets: number, receiptSeq?: number): RpgState => ({
    ...athlete(lv100, { power: 2, agility: 2, control: 4, endurance: 0 }), sets, techniqueProfileV1: TECHNIQUE_PROFILE_V1,
    ...(receiptSeq ? { rebuildReceiptV1: { seq: receiptSeq, before: { power: 3, agility: 2, control: 4, endurance: 0 }, after: { power: 2, agility: 2, control: 4, endurance: 0 }, retained: [] } } : {}),
  } as RpgState);
  const after = { power: 1, agility: 2, control: 4, endurance: 0 };
  it('is free the first time and again after the cooldown', () => {
    expect(respecRanks(base(100), after)?.rebuildReceiptV1).toMatchObject({ seq: 100, after });
    expect(respecRanks(base(100, 100 - RESPEC_COOLDOWN_SETS), after)).toBeDefined();
    expect(respecRanks(base(100, 90), after)).toBeUndefined();
  });
  it('can skip what is left of the cooldown for exactly the quoted earned Cash', () => {
    const r = base(100, 90);
    expect(respecSetsLeft(r)).toBe(15);
    expect(respecPriceCents(r)).toBe(15 * RESPEC_CENTS_PER_SET);
    expect(respecRanks(r, after, 1000)).toBeUndefined();
    const paid = respecRanks(r, after, respecPriceCents(r))!;
    expect(paid.rebuildReceiptV1).toMatchObject({ seq: 100, paidCents: 15 * RESPEC_CENTS_PER_SET });
    expect(respecRanks(base(100), after, 1)).toBeUndefined();
  });
  it('never repeats within one set', () => {
    expect(respecRanks(base(100, 100), after, respecPriceCents(base(100, 100)))).toBeUndefined();
  });
});

describe('Mission 2 · case-led economy evaluation', () => {
  it('keeps one-time collection PP bounded and finds no self-funding case loop', () => {
    expect(collectionSetPP(3)).toBe(36);
    expect(collectionSetPP(99)).toBe(COLLECTION_PP_CAP);
    // Observed mean PP refund per Sport case in the 1000-set harness stays under one PP.
    expect(chestPPReturn(1)).toBeLessThan(0.1);
  });
});

describe('Missions 3–4 · a seeded world that does not scale to the player', () => {
  const pairs = npcPopulation('42');
  it('is deterministic, sized, and keeps the authored rivals', () => {
    expect(pairs).toHaveLength(NPC_COUNT);
    expect(npcPopulation('42')).toEqual(pairs);
    expect(pairs.map(p => p.name)).toEqual(expect.arrayContaining(['Mia & Leo', 'Inez & Dani', 'Yara & Noa']));
    expect(new Set(pairs.map(p => p.name)).size).toBe(NPC_COUNT);
    expect(npcPopulation('43').filter(p => !p.authored).map(p => p.name)).not.toEqual(pairs.filter(p => !p.authored).map(p => p.name));
  });
  it('develops each pair on its own clock with a fade after its peak', () => {
    const p = pairs.find(x => !x.authored)!;
    expect(npcRating(p, 0)).toBeCloseTo(p.start);
    expect(npcRating(p, p.peakWeek)).toBeGreaterThan(p.start - 1e-9);
    expect(npcRating(p, p.peakWeek + 100)).toBeLessThan(npcRating(p, p.peakWeek));
    expect(winChance(104, 100)).toBeGreaterThan(.7);
  });
  const journal = (rating: number, weeks: number, wins = 3): WorldJournal =>
    ({ v: 2, identity: '42', startSeq: 55, seenSeq: 55 + weeks * WEEK_SETS, observedWins: '', openRating: rating*10, weeks: Array.from({ length: weeks }, () => ({ r: rating * 10, w: wins })) });
  it('rejects missing historical week and records only observed boundary', () => {
    const e=(wins:string)=>({identity:'42',crownSeq:4,matchSeq:wins.length,wins});
    expect(recordWorld(null,e('11110'),70)).toBeUndefined();
    let j=recordWorld(null,e('1111'),70)!;
    expect(j.weeks).toHaveLength(0);
    expect(recordWorld(j,e('111101'),99)).toBeUndefined();
    for(const bits of ['0','01','011','0110','01101']) j=recordWorld(j,e('1111'+bits),72)!;
    expect(j.weeks).toEqual([{r:700,w:3}]);
    expect(recordWorld(j,e('111101101'),99)).toBe(j);
  });
  it('earns its ranking: stronger athletes climb higher, and the start is the Club League', () => {
    const weak = simulateWorld(journal(70, 20)), mid = simulateWorld(journal(105, 40)), strong = simulateWorld(journal(124, 120, 5));
    expect(weak.results[0]!.tier).toBe('club');
    expect(weak.rank!).toBeGreaterThan(mid.rank!);
    expect(mid.rank!).toBeGreaterThan(strong.rank!);
    expect(strong.rank).toBeLessThanOrEqual(3);
    expect(strong.record.majors.length).toBeGreaterThan(0);
    expect(strong.record.bestRank).toBe(1);
    expect(simulateWorld(journal(105, 40))).toEqual(mid);
    expect(mid.ranking.map(s => s.id)).toContain(PLAYER);
  });
  it('separates seasons from the permanent record', () => {
    const w = simulateWorld(journal(118, 45));
    expect(w.season).toBe(3);
    expect(w.seasonWeek).toBe(5);
    expect(w.record.titles.club + w.record.titles.open + w.record.titles.regional + w.record.titles.national + w.record.titles.tour + w.record.titles.major)
      .toBeGreaterThan(0);
  });
});

describe('Mission 5 · one next world goal on Home', () => {
  it('names the next circuit, the climb to No. 1 and the defence after it', () => {
    expect(worldGoal(undefined, en)).toContain('Club League');
    expect(worldGoal(simulateWorld({ v: 2, identity: '42', startSeq: 0, seenSeq: 0, observedWins: '', openRating: 700, weeks: Array.from({ length: 6 }, () => ({ r: 700, w: 3 })) }), en)).toMatch(/^Reach the Open Series: top 64/);
    const top = simulateWorld({ v: 2, identity: '42', startSeq: 0, seenSeq: 0, observedWins: '', openRating: 700, weeks: Array.from({ length: 120 }, () => ({ r: 1250, w: 5 })) });
    expect(worldGoal(top, en)).toMatch(top.rank === 1 ? /^Defend No\. 1/ : /^Win back No\. 1/);
  });
  it('renders only inside the Long-Term TEST and only after the Crown', () => {
    expect(renderToStaticMarkup(<WorldCard t={en} you="You" />)).toBe('');
    expect(renderToStaticMarkup(<LongTermProvider value={{ active: true, rating: 70, crowned: false, weekSets: 0 }}><WorldCard t={en} you="You" /></LongTermProvider>)).toBe('');
    const world = simulateWorld({ v: 2, identity: '42', startSeq: 0, seenSeq: 0, observedWins: '', openRating: 700, weeks: Array.from({ length: 8 }, () => ({ r: 760, w: 3 })) });
    const html = renderToStaticMarkup(<LongTermProvider value={{ active: true, durableWorld:true, rating: 76, crowned: true, weekSets: 2, world }}><WorldCard t={en} you="You" /></LongTermProvider>);
    expect(html).toContain('data-testid="long-term-world-goal"');
    expect(html).toContain('Simulated last week');
    expect(html).toContain('week 2/5 ordinary sets');
  });
});

it('paid rebuild receipts are valid only in Vision Long-Term authority', () => {
  const r = { ...athlete(lv100, { power: 2, agility: 2, control: 4, endurance: 0 }), sets: 100, techniqueProfileV1: TECHNIQUE_PROFILE_V1 } as RpgState;
  const paid = respecRanks({ ...r, rebuildReceiptV1: { seq: 95, before: { power: 3, agility: 2, control: 4, endurance: 0 }, after: r.ranks, retained: [] } } as RpgState,
    { power: 1, agility: 2, control: 4, endurance: 0 }, 20 * RESPEC_CENTS_PER_SET)!;
  expect(validRebuildReceipt(paid)).toBe(false);
  expect(validRebuildReceipt(paid,true)).toBe(true);
  expect(validRebuildReceipt({ ...paid, rebuildReceiptV1: { ...paid.rebuildReceiptV1!, paidCents: 0 } },true)).toBe(false);
});
