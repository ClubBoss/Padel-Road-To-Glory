import { describe, expect, it } from 'vitest';
import { localCareerUrl } from './local-career-profile.mjs';
import { sessionPaceEnabled } from '../src/experimental/waveX2/sessionPace';
import { kitFittingEnabled } from '../src/experimental/waveX2/kitFitting';
import { clubhouseUxEnabled } from '../src/experimental/waveX2/livingSession';
import { inc2Query } from '../src/experimental/incrementalV02/flag';

describe('loopback ordinary career launch', () => {
  it('enters the real playtest route with existing ordinary feature gates', () => {
    const url = localCareerUrl();
    expect(url.origin).toBe('http://127.0.0.1:5197');
    expect(url.pathname).toBe('/playtest');
    expect(inc2Query(url.search)).toBe(true);
    expect(clubhouseUxEnabled(url.pathname, url.searchParams, true)).toBe(true);
    expect(sessionPaceEnabled(url.pathname, url.searchParams)).toBe(true);
    expect(kitFittingEnabled(url.pathname, url.search)).toBe(true);
    expect(url.searchParams.get('talent3')).toBe('1'); // Existing V2 receiving-side controls.
    expect(['cup','arena','liveChangeover1','offline','savekey'].some(flag => url.searchParams.has(flag))).toBe(false);
  });
  it('allows only feature-level disabling and supported locale/port', () => {
    const url = localCareerUrl({ port: 5500, lang: 'ru', disable: ['sessionPace1'] });
    expect(url.searchParams.get('lang')).toBe('ru');
    expect(sessionPaceEnabled(url.pathname, url.searchParams)).toBe(false);
    expect(kitFittingEnabled(url.pathname, url.search)).toBe(true);
    expect(() => localCareerUrl({ disable: ['inc2'] })).toThrow();
    expect(() => localCareerUrl({ port: 80 })).toThrow();
  });
});
