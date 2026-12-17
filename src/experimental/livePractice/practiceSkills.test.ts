import { describe, expect, it } from 'vitest';
import { stageSetup } from './careerSetup';
import { physicalBuildsV1 } from './physicalV1';
import { PRACTICE_FEEDS, practiceRehearsal, practiceRehearsalHref, rehearsalContact } from './practiceRehearsal';
import { PracticePoint, RACKET_COORDINATION_V1, replayPoint } from './simulation';

describe('fixed skills practice', () => {
  it.each(['volley', 'glass', 'overhead'] as const)('offers an isolated %s objective and reports actual Alex contact, not who won', skill => {
    const [pathname, search] = practiceRehearsalHref(skill, 'en').split('?');
    const url = { pathname: pathname!, searchParams: new URLSearchParams(search) };
    expect(practiceRehearsal(url.pathname, url.searchParams, false, 'intermediate')).toBe(skill);
    expect(practiceRehearsal(url.pathname, url.searchParams, true, 'intermediate')).toBeUndefined();
    url.searchParams.set('drill', 'attack');
    expect(practiceRehearsal(url.pathname, url.searchParams, false, 'intermediate')).toBeUndefined();
    const setup = stageSetup('intermediate').setup;
    const p = new PracticePoint(PRACTICE_FEEDS[skill], undefined, setup.styles, physicalBuildsV1(setup),
      'near', undefined, RACKET_COORDINATION_V1);
    while (p.tick < 1800 && !p.result) p.step(null);
    expect(p.result).toBeDefined();
    expect(rehearsalContact(skill, p.events)).toBe('contact');
    expect(rehearsalContact(skill, replayPoint(p.replayData()).events)).toBe('contact');
    expect(rehearsalContact(skill, p.events.filter(e => e.kind !== 'stroke' || e.actor !== 'alex'))).toBe('no-contact');
    if (skill !== 'volley') expect(p.result?.winner).toBe('far');
  });
});

it('does not credit a later target stroke after the first Alex contact missed the objective', () => {
  const setup = stageSetup('intermediate').setup;
  const serve = (skill: 'glass' | 'volley') => {
    const p = new PracticePoint(PRACTICE_FEEDS[skill], undefined, setup.styles, physicalBuildsV1(setup),
      'near', undefined, RACKET_COORDINATION_V1);
    while (p.tick < 1800 && !p.result) p.step(null);
    return p.events;
  };
  expect(rehearsalContact('volley', [...serve('glass'), ...serve('volley')])).toBe('missed');
});
