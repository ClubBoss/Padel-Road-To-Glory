import { clubExhibitionEnabled } from '../src/experimental/livingWorld7/clubExhibition';
import { livingUniverseEnabled } from '../src/experimental/livingUniverse/LivingUniverse';
import { isLivingV05 } from '../src/experimental/livingCareerV05/livingV05';
import { livingWorldEnabled } from '../src/experimental/livingWorld7/worldModel';
import { pastSeriesCaseEnabled } from '../src/experimental/waveX2/pastSeriesCase';
import { trialResultEnabled } from '../src/experimental/liveSettlement/verifiedTrialPartner';
import { crownSeriesEnabled } from '../src/experimental/livingWorld7/postCrownSeries';
import { describe, expect, it } from 'vitest';
import { localCareerUrl } from './local-career-profile.mjs';
import { sessionPaceEnabled } from '../src/experimental/waveX2/sessionPace';
import { kitFittingEnabled } from '../src/experimental/waveX2/kitFitting';
import { clubhouseUxEnabled } from '../src/experimental/waveX2/livingSession';
import { inc2CareerDb, inc2Ladder, inc2Query } from '../src/experimental/incrementalV02/flag';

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

describe('explicit full career composition', () => {
  it('keeps existing flags unchanged and only adds the compatible ordinary options', () => {
    const base = localCareerUrl();
    const full = localCareerUrl({profile:'full'});
    for (const [flag,value] of base.searchParams) expect(full.searchParams.getAll(flag)).toEqual([value]);
    expect(full.origin + full.pathname).toBe(base.origin + base.pathname);
    expect(inc2CareerDb(full.search)).toBe(inc2CareerDb(base.search));
    expect(inc2Ladder(full.search)).toBe(inc2Ladder(base.search));
    expect(isLivingV05(true,true,full.searchParams)).toBe(true);
    expect(full.searchParams.get('careerNotes4')).toBe('1');
    expect(livingUniverseEnabled(base.pathname,base.searchParams,true)).toBe(false);
    expect(livingUniverseEnabled(full.pathname,full.searchParams,isLivingV05(true,true,full.searchParams))).toBe(true);
    expect(livingUniverseEnabled(full.pathname,full.searchParams,false)).toBe(false);
    expect(livingWorldEnabled(full.search)).toBe(true);
    expect(full.searchParams.get('partnership1')).toBe('1');
    expect(full.searchParams.get('clubGoal1')).toBe('1');
    expect(pastSeriesCaseEnabled(full.pathname,full.search)).toBe(true);
    expect(trialResultEnabled(full.pathname,full.search)).toBe(true);
    expect(crownSeriesEnabled(full.pathname,full.search)).toBe(true);
    expect(crownSeriesEnabled(base.pathname,base.search)).toBe(false);
    expect(clubExhibitionEnabled(base.search)).toBe(false);
    expect(clubExhibitionEnabled(full.search)).toBe(true);
    expect(full.searchParams.has('clubRivalChoices1')).toBe(false);
    expect(sessionPaceEnabled(full.pathname, full.searchParams)).toBe(true);
    expect(['cup','cupRoad5','arena','liveChangeover1','offline','savekey','proof','academy1','inc2ladder']
      .some(flag => full.searchParams.has(flag))).toBe(false);
  });
  it('respects explicit disables without adding inactive dependent flags', () => {
    const url = localCareerUrl({profile:'full', disable:['living5','pastSeriesCase']});
    expect(['living5','universe4','clubGoal1','partnership1','pastSeriesCase'].some(flag=>url.searchParams.has(flag))).toBe(false);
    expect(url.searchParams.get('clubSeries1')).toBe('1');
    expect(clubExhibitionEnabled(url.search)).toBe(false);
    expect(clubExhibitionEnabled(localCareerUrl({profile:'full', disable:['world7']}).search)).toBe(false);
    expect(clubExhibitionEnabled(localCareerUrl({profile:'full', disable:['clubExhibition1']}).search)).toBe(false);
    expect(() => localCareerUrl({profile:'arena'})).toThrow();
    expect(() => localCareerUrl({profile:'full', disable:['inc2']})).toThrow();
  });
});
