import { describe, expect, it } from 'vitest';
import { stageSetup } from './careerSetup';
import { physicalBuildsV1 } from './physicalV1';
import { PracticePoint, RACKET_COORDINATION_V1, replayPoint } from './simulation';
import { canOfferPracticeRehearsal, practiceRehearsal, PRACTICE_FEEDS, practiceRehearsalHref } from './practiceRehearsal';

const url = (locale: 'en' | 'ru' = 'en') => {
  const [pathname, search] = practiceRehearsalHref('volley', locale).split('?');
  return { pathname: pathname!, search, searchParams: new URLSearchParams(search) };
};
describe('standalone volley rehearsal', () => {
  it('only opens the existing fixed physical volley feed in standalone fixture practice', () => {
    for (const lang of ['en', 'ru'] as const) {
      const launch = url(lang);
      expect(launch.searchParams.get('lang')).toBe(lang);
      expect(practiceRehearsal(launch.pathname, launch.searchParams, false, 'intermediate')).toBe('volley');
      expect(practiceRehearsal(launch.pathname + '/', launch.searchParams, false, 'intermediate')).toBe('volley');
      expect(practiceRehearsal('/playtest', launch.searchParams, false, 'intermediate')).toBeUndefined();
      expect(practiceRehearsal(launch.pathname, launch.searchParams, true, 'intermediate')).toBeUndefined();
      expect(practiceRehearsal(launch.pathname, launch.searchParams, false, 'career')).toBeUndefined();
      expect(practiceRehearsal(launch.pathname, launch.searchParams, false, undefined)).toBeUndefined();
    }
    const plain = new URLSearchParams();
    expect(canOfferPracticeRehearsal('/practice/live', plain, false, undefined)).toBe(true);
    expect(canOfferPracticeRehearsal('/practice/live', plain, true, 'intermediate')).toBe(false);
    expect(canOfferPracticeRehearsal('/practice/live', plain, false, 'career')).toBe(false);
    expect(canOfferPracticeRehearsal('/practice/live', new URLSearchParams('softAngleA1=adaptive'), false, 'intermediate')).toBe(false);
    expect(canOfferPracticeRehearsal('/practice/live', new URLSearchParams('entry=career'), false, 'intermediate')).toBe(false);
    expect(canOfferPracticeRehearsal('/practice/live', new URLSearchParams('savekey=x'), false, undefined)).toBe(false);
  });
  it.each(['mode=set', 'setup=career', 'savekey=x', 'entry=career', 'softAngleA1=adaptive', 'upgrade=all', 'rehearsal=volley'])
  ('declines mixed or duplicate query %s', extra => {
    const launch = url();
    const query = new URLSearchParams(launch.search + '&' + extra);
    expect(practiceRehearsal(launch.pathname, query, false, 'intermediate')).toBeUndefined();
  });
  it('admits a real Alex volley through existing swing authority and never changes the replay kernel', () => {
    const setup = stageSetup('intermediate').setup;
    const create = () => new PracticePoint(PRACTICE_FEEDS.volley, undefined, setup.styles, physicalBuildsV1(setup),
      'near', undefined, RACKET_COORDINATION_V1);
    const ordinary = create();
    const held = create();
    const repeated = create();
    for (const p of [ordinary, repeated]) {
      while (p.tick < 1800 && !p.result) p.step(null);
      expect(p.result).toBeDefined();
    }
    while (held.tick < 1800 && !held.result) {
      if (held.tick < 120) held.step(null, { x: .38, y: -.68 }, { held: true }); else held.step(null);
    }
    expect(held.result).toBeDefined();
    expect(repeated.replayData()).toEqual(ordinary.replayData());
    expect(ordinary.events).toContainEqual(expect.objectContaining({ kind: 'stroke', actor: 'alex', action: expect.stringMatching(/^volley_/) }));
    expect(held.events).toContainEqual(expect.objectContaining({ kind: 'stroke', actor: 'alex', action: expect.stringMatching(/^volley_/), requested: 'pressure', resolved: 'pressure' }));
    expect(held.replayData().racketVersion).toBe(RACKET_COORDINATION_V1);
    expect(replayPoint(held.replayData()).events).toEqual(held.events);
  });
});
