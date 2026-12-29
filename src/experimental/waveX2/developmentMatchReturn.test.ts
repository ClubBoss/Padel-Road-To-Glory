import { describe, expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { matchIntent, nextMatch, type NextMatch } from './waveX2Model';
import { developmentMatchMode, earlyDevelopmentPointRoute } from './developmentMatchReturn';

const fresh = createArchiveCareer(1000, 'sport-stable');
const crown = { ...fresh, cleared: FRONTIERS.length, matchSeq: 21 };
const gates = { clubhouseV2: true, recovery: false };
const quick = nextMatch(crown);

describe('development return to existing Matchday intent', () => {
  it('retains Live and accepts the actual post-Crown ordinary Quick rival without rewriting the intent', () => {
    expect(developmentMatchMode(fresh, nextMatch(fresh), { ...gates, clubhouseV2: false })).toBe('live');
    expect(quick.live).toBe(false);
    const pinned = Object.freeze(quick);
    expect(developmentMatchMode(crown, pinned, gates)).toBe('quick');
    expect(pinned).toEqual(nextMatch(crown));
  });
  it('does not replace a stale, absent, title or Cup opponent with a default', () => {
    for (const intent of [null, { ...quick, rivalName: 'unknown' }, { ...quick, champion: true },
      { ...quick, arenaEvent: 'glass' } as NextMatch, { ...quick, ordinaryName: 'unknown' }]) {
      expect(developmentMatchMode(crown, intent, gates)).toBeUndefined();
    }
    expect(developmentMatchMode(crown, matchIntent(crown, { kind: 'ordinary', name: 'unknown' }), gates)).toBeUndefined();
  });
  it('withholds shortcuts during recovery, draft and tour, or outside the Quick feature boundary', () => {
    expect(developmentMatchMode(crown, quick, { ...gates, clubhouseV2:false })).toBeUndefined();
    expect(developmentMatchMode(crown, quick, { ...gates, recovery:true })).toBeUndefined();
    expect(developmentMatchMode({ ...crown, draft: {} as NonNullable<typeof crown.draft> }, quick, gates)).toBeUndefined();
    expect(developmentMatchMode({ ...crown, tour: { active: {} } as NonNullable<typeof crown.tour> }, quick, gates)).toBeUndefined();
    expect(developmentMatchMode(fresh, { ...nextMatch(fresh), live:false }, gates)).toBeUndefined();
  });
});

describe('new early-development points route', () => {
  it('only permits the actual early ordinary or currently admitted title Live rival', () => {
    const ordinary = nextMatch(fresh);
    expect(earlyDevelopmentPointRoute(fresh, ordinary)).toBe(true);
    const admitted = {...fresh, localWins: 2};
    const title = nextMatch(admitted);
    expect(title.champion).toBe(true);
    expect(earlyDevelopmentPointRoute(admitted, title)).toBe(true);
    expect(earlyDevelopmentPointRoute(fresh, title)).toBe(false);
    expect(earlyDevelopmentPointRoute(fresh, {...ordinary, rivalName: 'unknown'})).toBe(false);
  });
  it('excludes the post-Crown route, protected intents, trial, draft, and active tour', () => {
    const ordinary = nextMatch(fresh);
    expect(earlyDevelopmentPointRoute(crown, {...quick, live:true})).toBe(false);
    for (const intent of [null, {...ordinary, live:false}, {...ordinary, arenaEvent:'glass'} as NextMatch, {...ordinary, elite:true}]) {
      expect(earlyDevelopmentPointRoute(fresh, intent)).toBe(false);
    }
    expect(earlyDevelopmentPointRoute({...fresh, trialPartner:'trial'}, ordinary)).toBe(false);
    expect(earlyDevelopmentPointRoute({...fresh, draft:{} as NonNullable<typeof fresh.draft>}, ordinary)).toBe(false);
    expect(earlyDevelopmentPointRoute({...fresh, tour:{active:{}} as NonNullable<typeof fresh.tour>}, ordinary)).toBe(false);
  });
});
