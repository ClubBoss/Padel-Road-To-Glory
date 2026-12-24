import { describe, expect, it } from 'vitest';
import { ARCHIVE_MODELS, archiveModelsFor, freshArchive, type ModelId } from '../bplus/archive';
import { createDelta } from '../w19/deltaEngine';
import { careerReputationFlag } from './flag';
import { careerView, deedById, freshCareerBlock, settleCareer, showcaseCrowd, wantedSeries } from './model';
import { deedGoal } from './ReputationCard';

const signature = 'unifiedPremiumTestV1=1&careerReputation1=1&manualServiceCareer1=6&collectionMastery1=2&visualPilot1=1&regionalRotation1=1&racketRolesV1=1&rarityOverlapV1=1&worldDraw1=1&authoredKitMotion1=1';
const inc = { tier: 0, contentDone: 0, career: freshCareerBlock() };
const gear = ARCHIVE_MODELS.filter(m => m.tier === 1 && m.grade === 'common' && m.slot !== 'racket').map(m => m.id);
const makeState = (owned: ModelId[], roles = true) => ({ ...createDelta(0), archive: { ...freshArchive('sport-stable'), ...(roles ? { racketRolesV1: 1 as const } : {}), owned } });

describe('combined Premium reputation contract', () => {
  it('accepts only the full unambiguous new signature; traditional V4 still works', () => {
    const q = new URLSearchParams(signature);
    expect(careerReputationFlag(q)).toBe('on');
    for (const [key, val] of q) {
      const missing = new URLSearchParams(q), repeated = new URLSearchParams(q), wrong = new URLSearchParams(q);
      missing.delete(key); repeated.append(key, val); wrong.set(key, '0');
      for (const malformed of [missing, repeated, wrong]) expect(careerReputationFlag(malformed)).not.toBe('on');
    }
    expect(careerReputationFlag('manualServiceCareer1=4&collectionMastery1=2&visualPilot1=1&careerReputation1=1')).toBe('on');
    expect(careerReputationFlag(signature.replace('manualServiceCareer1=6', 'manualServiceCareer1=4'))).toBe('invalid');
  });
  for (const role of ['drive', 'precision'] as const) it('credits a complete six-slot family series once with ' + role, () => {
    const d = makeState([...gear, `1:racket:common:${role}`]), earned = settleCareer(d, inc)!;
    expect(earned.log.filter(([id]) => id === 'series-1')).toHaveLength(1);
    expect(settleCareer(d, { ...inc, career: earned })).toBe(earned);
    expect(wantedSeries(d)?.grade).not.toBe('common');
    expect(showcaseCrowd(inc, d.archive.owned)).toBe(7);
    const second: ModelId = role === 'drive' ? '1:racket:common:precision' : '1:racket:common:drive';
    const both = makeState([...d.archive.owned, second]);
    expect(showcaseCrowd(inc, both.archive.owned)).toBe(7);
    expect(settleCareer(both, { ...inc, career: earned })?.log.filter(([id]) => id.startsWith('series-'))).toEqual([['series-1', 0]]);
    expect(archiveModelsFor(d.archive)).toHaveLength(98);
  });
  it('names both eligible racket alternatives, not an unobtainable base; chance remains any new item', () => {
    const goalFor = (roles: boolean) => { const d = makeState(gear, roles); return deedGoal(d, { deed: deedById('series-1')!, have: 0, cost: 0 }, careerView(d, inc)!); };
    const combined = goalFor(true), legacy = goalFor(false);
    expect(combined.have).toBe(5); expect(combined.need).toBe(6);
    expect(combined.brings![0]).toContain('Drive or Precision');
    expect(combined.brings![1]).toContain('Drive или Precision');
    expect(combined.brings![0]).toContain('any new item:');
    expect(legacy.brings![0]).not.toContain('Precision');
    expect(showcaseCrowd(inc, [...gear, '1:racket:common'])).toBe(7);
  });
});
