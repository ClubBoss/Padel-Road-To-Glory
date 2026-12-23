import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { playCareer } from '../../../scripts/economy-pilot/playable';
import { BASE_SEED } from '../../../scripts/economy-pilot/trace';
import type { RankedCupEvent, RankedCupV1 } from '../longTerm/rankedCup';
import type { RankedPlayerLeg } from '../longTerm/rankedWorld';
import type { DeltaState } from '../w19/deltaEngine';
import { CareerAmbitions } from './CareerAmbitions';
import { CollectionMasteryProvider, earnedRecord } from './context';
import { upgradeOutlook } from './outlook';
import { primeTitle } from './primeTitles';
import { drawOdds, nextLevelGain } from './rules';

const en = (a: string) => a;
const leg = (o: number, i: 0 | 1, won: boolean): RankedPlayerLeg => ({ eventOrdinal: o, legIndex: i, seq: o * 10 + i, matchId: `m${o}${i}`, rivalId: 'r', won, gamesFor: won ? 6 : 2, gamesAgainst: won ? 2 : 6, setupDigest: 'd' });
import { authoredRivalPair } from '../livePractice/npcSportingIdentity';
import { FRONTIERS } from '../w181/idleBattlerEngine';
const authored = FRONTIERS.flatMap((f, club) => f.ordinaryRivals.map(r => ({ p: authoredRivalPair(r.name)?.[0], club }))).filter(x => x.p).slice(0, 3);
const pair = (i: number) => ({ id: authored[i]!.p!.pairId, name: authored[i]!.p!.pairName, club: authored[i]!.club, role: 'ordinary' as const });
const event = (o: number, legs: RankedPlayerLeg[], tier?: 'regional'): RankedCupEvent => ({ ordinal: o, startedSeq: o * 10, qualifiedBy: 1,
  roster: [pair(0), pair(1), pair(2)], legs, ...(tier ? { tier, qualifiedOpenBy: 1 } : {}) } as RankedCupEvent);

describe('Collection Mastery TEST career loop', () => {
  it('counts only Cups the player actually won on court', () => {
    const cup: RankedCupV1 = { v: 1, identity: 'me', nextOrdinal: 4, cancelled: [], completed: [
      event(1, [leg(1, 0, true), leg(1, 1, true)]), event(2, [leg(2, 0, true), leg(2, 1, false)]), event(3, [leg(3, 0, true), leg(3, 1, true)], 'regional')] };
    expect(earnedRecord('me', cup)).toEqual({ cups: { open: 1, regional: 1, national: 0, world: 0 }, finals: 3, played: 3, bestCup: 'regional' });
    expect(earnedRecord('someone-else', cup).played).toBe(0);
    expect(earnedRecord('me', undefined).cups.open).toBe(0);
  });

  it('puts earned Cups and voluntary personal ambitions on the Home shelf, only in the TEST', async () => {
    let d: DeltaState | undefined;
    await playCareer(BASE_SEED, 'returning', 'rpg3', 300, 'mixed', (s, n) => { if (n === 300) d = s.delta; }, [300], .6, 'top', undefined, false, 2);
    const record = {cups:{open:1,regional:1,national:1,world:1},finals:7,played:10};
    const html = renderToStaticMarkup(<CollectionMasteryProvider value={{ variant: 2, record }}><CareerAmbitions state={d!} t={en} /></CollectionMasteryProvider>);
    expect(html).toContain('earned-cup-open'); expect(html).not.toContain('Win the Open Cup'); expect(html).toContain('Cup finals reached: 7'); expect(html).toContain('career-ambitions-goals');
    expect(renderToStaticMarkup(<CareerAmbitions state={d!} t={en} />)).toBe('');
  }, 300_000);

  it('tells when an unworn item can overtake the worn one through its own levels', async () => {
    let d: DeltaState | undefined;
    await playCareer(BASE_SEED, 'returning', 'rpg3', 300, 'mixed', (s, n) => { if (n === 300) d = s.delta; }, [300], .6, 'top', undefined, false, 2);
    const p = d!.archive!;
    const wornId = Object.values(p.equipped)[0]!;
    expect(upgradeOutlook(p, wornId).worn).toBe(true);
    const unworn = p.owned.filter(id => !Object.values(p.equipped).includes(id)).map(id => upgradeOutlook(p, id));
    expect(unworn.length).toBeGreaterThan(0);
    for (const o of unworn) { expect(o.worn).toBe(false); if (o.beatsWornAt) expect(o.maxShare).toBeGreaterThan(1); else expect(o.maxShare).toBeLessThanOrEqual(1); }
  }, 300_000);

  it('names Prime milestones as recognition only', () => {
    expect(primeTitle(0).now).toBeUndefined(); expect(primeTitle(31).now![1]).toBe('Master'); expect(primeTitle(31).toNext).toBe(14);
  });
  it('states the exact draw odds and what the next item level adds', () => {
    expect(drawOdds(1)).toBe('80% common, 19% rare, 1% epic'); expect(drawOdds(4)).toContain('1% Legendary');
    const g = nextLevelGain('4:racket:legendary', 1)!;
    expect(g.map(([n]) => n[0])).toEqual(['PWR', 'AGI', 'CTL']);
    expect(g[0]![1]).toBeCloseTo(.9 * (1.9 + 1.8) * .03, 6);
    expect(nextLevelGain('4:racket:legendary', 10)).toBeUndefined();
  });
});
